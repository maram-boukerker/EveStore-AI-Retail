const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const ALLOWED_EVENT_TYPES = new Set(["model", "realtime"]);

const localizeProductName = (value) => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.fr || value.ar || Object.values(value).find(Boolean) || "Product";
  }

  return "Product";
};

const formatCsvCell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const parsePeriodDays = (value) => {
  const parsedValue = Number(value);
  if (!Number.isFinite(parsedValue)) {
    return 30;
  }

  return Math.min(365, Math.max(1, Math.floor(parsedValue)));
};

const postArEvent = async (req, res) => {
  try {
    const { productId, type, loadTime } = req.body || {};
    const normalizedType = String(type || "").trim().toLowerCase();
    const normalizedLoadTime = Math.max(0, Math.floor(Number(loadTime) || 0));

    if (!productId) {
      return res.status(400).json({ error: "Product ID is required." });
    }

    if (!ALLOWED_EVENT_TYPES.has(normalizedType)) {
      return res.status(400).json({ error: "Invalid AR analytics event type." });
    }

    if (!normalizedLoadTime) {
      return res.status(400).json({ error: "Load time is required." });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    const event = await prisma.arAnalytics.create({
      data: {
        productId,
        userId: req.user?.userId || null,
        type: normalizedType,
        loadTime: normalizedLoadTime,
      },
    });

    res.status(201).json({ data: event });
  } catch (error) {
    console.error("Create AR analytics event error:", error);
    res.status(500).json({ error: "Failed to log AR analytics event." });
  }
};

const getArSummary = async (req, res) => {
  try {
    const period = parsePeriodDays(req.query.period || req.query.days);
    const periodStart = new Date();
    periodStart.setHours(0, 0, 0, 0);
    periodStart.setDate(periodStart.getDate() - (period - 1));

    const [arProducts, groupedMetrics, recentEvents, totalsByType] = await Promise.all([
      prisma.product.findMany({
        where: {
          OR: [
            { arLevel: { not: "none" } },
            { modelUrl: { not: null } },
            { realtimeEmbedUrl: { not: null } },
          ],
        },
        orderBy: [{ updatedAt: "desc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          arLevel: true,
          realtimeMode: true,
          modelUrl: true,
          realtimeEmbedUrl: true,
          has3DModel: true,
          aiTryOnEnabled: true,
        },
      }),
      prisma.arAnalytics.groupBy({
        by: ["productId", "type"],
        where: {
          timestamp: {
            gte: periodStart,
          },
        },
        _count: {
          _all: true,
        },
        _avg: {
          loadTime: true,
        },
      }),
      prisma.arAnalytics.findMany({
        where: {
          timestamp: {
            gte: periodStart,
          },
        },
        orderBy: {
          timestamp: "asc",
        },
        select: {
          productId: true,
          type: true,
          loadTime: true,
          timestamp: true,
        },
      }),
      prisma.arAnalytics.groupBy({
        by: ["type"],
        where: {
          timestamp: {
            gte: periodStart,
          },
        },
        _count: {
          _all: true,
        },
        _avg: {
          loadTime: true,
        },
      }),
    ]);

    const metricMap = new Map();
    groupedMetrics.forEach((entry) => {
      const productMetrics = metricMap.get(entry.productId) || {
        modelViews: 0,
        realtimeViews: 0,
        averageModelLoadTime: 0,
        averageRealtimeLoadTime: 0,
      };

      if (entry.type === "model") {
        productMetrics.modelViews = entry._count._all;
        productMetrics.averageModelLoadTime = Math.round(Number(entry._avg.loadTime) || 0);
      }

      if (entry.type === "realtime") {
        productMetrics.realtimeViews = entry._count._all;
        productMetrics.averageRealtimeLoadTime = Math.round(Number(entry._avg.loadTime) || 0);
      }

      metricMap.set(entry.productId, productMetrics);
    });

    const products = arProducts.map((product) => {
      const metrics = metricMap.get(product.id) || {
        modelViews: 0,
        realtimeViews: 0,
        averageModelLoadTime: 0,
        averageRealtimeLoadTime: 0,
      };

      return {
        productId: product.id,
        productName: localizeProductName(product.name),
        slug: product.slug,
        arLevel: product.arLevel,
        realtimeMode: product.realtimeMode,
        modelUrl: product.modelUrl,
        realtimeEmbedUrl: product.realtimeEmbedUrl,
        has3DModel: Boolean(product.has3DModel || product.modelUrl),
        aiTryOnEnabled: Boolean(product.aiTryOnEnabled),
        modelViews: metrics.modelViews,
        realtimeViews: metrics.realtimeViews,
        totalViews: metrics.modelViews + metrics.realtimeViews,
        averageModelLoadTime: metrics.averageModelLoadTime,
        averageRealtimeLoadTime: metrics.averageRealtimeLoadTime,
      };
    });

    const trendMap = new Map();
    recentEvents.forEach((event) => {
      const dateKey = event.timestamp.toISOString().slice(0, 10);
      const existing = trendMap.get(dateKey) || {
        date: dateKey,
        modelTotal: 0,
        modelCount: 0,
        realtimeTotal: 0,
        realtimeCount: 0,
        totalViews: 0,
      };

      if (event.type === "model") {
        existing.modelTotal += Number(event.loadTime) || 0;
        existing.modelCount += 1;
      }

      if (event.type === "realtime") {
        existing.realtimeTotal += Number(event.loadTime) || 0;
        existing.realtimeCount += 1;
      }

      existing.totalViews += 1;
      trendMap.set(dateKey, existing);
    });

    const loadTimeTrend = Array.from(trendMap.values()).map((entry) => ({
      date: entry.date,
      modelAverageLoadTime: entry.modelCount ? Math.round(entry.modelTotal / entry.modelCount) : 0,
      realtimeAverageLoadTime: entry.realtimeCount
        ? Math.round(entry.realtimeTotal / entry.realtimeCount)
        : 0,
      totalViews: entry.totalViews,
    }));

    const totals = {
      totalProductsWithAr: products.length,
      totalEvents: products.reduce((sum, product) => sum + product.totalViews, 0),
      totalModelViews: products.reduce((sum, product) => sum + product.modelViews, 0),
      totalRealtimeViews: products.reduce((sum, product) => sum + product.realtimeViews, 0),
      averageModelLoadTime: 0,
      averageRealtimeLoadTime: 0,
    };

    totalsByType.forEach((entry) => {
      if (entry.type === "model") {
        totals.averageModelLoadTime = Math.round(Number(entry._avg.loadTime) || 0);
      }
      if (entry.type === "realtime") {
        totals.averageRealtimeLoadTime = Math.round(Number(entry._avg.loadTime) || 0);
      }
    });

    const topViewedProducts = [...products]
      .sort((left, right) => right.totalViews - left.totalViews)
      .slice(0, 8)
      .map((product) => ({
        productId: product.productId,
        productName: product.productName,
        totalViews: product.totalViews,
      }));

    res.json({
      period,
      totals,
      products,
      topViewedProducts,
      loadTimeTrend,
    });
  } catch (error) {
    console.error("Get AR analytics summary error:", error);
    res.status(500).json({ error: "Failed to load AR analytics summary." });
  }
};

const exportArAssets = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { arLevel: { not: "none" } },
          { modelUrl: { not: null } },
          { realtimeEmbedUrl: { not: null } },
        ],
      },
      orderBy: [{ updatedAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        arLevel: true,
        has3DModel: true,
        modelUrl: true,
        aiTryOnEnabled: true,
        aiTryOnProvider: true,
        aiTryOnEndpoint: true,
        realtimeMode: true,
        realtimeProvider: true,
        realtimeEmbedUrl: true,
        realtimeLaunchUrl: true,
        realtimeAssetId: true,
        updatedAt: true,
      },
    });

    const headers = [
      "Product ID",
      "Product Name",
      "Slug",
      "AR Level",
      "Has 3D Model",
      "Model URL",
      "AI Try-On Enabled",
      "AI Provider",
      "AI Endpoint",
      "Realtime Mode",
      "Realtime Provider",
      "Realtime Embed URL",
      "Realtime Launch URL",
      "Realtime Asset ID",
      "Updated At",
    ];

    const rows = products.map((product) => [
      product.id,
      localizeProductName(product.name),
      product.slug,
      product.arLevel,
      product.has3DModel ? "yes" : "no",
      product.modelUrl || "",
      product.aiTryOnEnabled ? "yes" : "no",
      product.aiTryOnProvider || "",
      product.aiTryOnEndpoint || "",
      product.realtimeMode || "none",
      product.realtimeProvider || "",
      product.realtimeEmbedUrl || "",
      product.realtimeLaunchUrl || "",
      product.realtimeAssetId || "",
      product.updatedAt ? product.updatedAt.toISOString() : "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => formatCsvCell(value)).join(","))
      .join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="ar_assets_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.status(200).send(csv);
  } catch (error) {
    console.error("Export AR assets error:", error);
    res.status(500).json({ error: "Failed to export AR assets." });
  }
};

module.exports = {
  postArEvent,
  getArSummary,
  exportArAssets,
};
