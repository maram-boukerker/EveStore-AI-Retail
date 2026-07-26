const http = require("http");
const handler = require("serve-handler");

const createOpsStaticServer = ({ buildDirectory, port = 5123 }) =>
  new Promise((resolve, reject) => {
    const server = http.createServer((request, response) =>
      handler(request, response, {
        public: buildDirectory,
        cleanUrls: false,
        rewrites: [{ source: "**", destination: "/index.html" }],
      })
    );

    server.on("error", (error) => {
      reject(error);
    });

    server.listen(port, "127.0.0.1", () => {
      resolve({
        origin: `http://localhost:${port}`,
        close: () =>
          new Promise((done) => {
            if (!server.listening) {
              done();
              return;
            }
            server.close(() => done());
          }),
      });
    });
  });

module.exports = {
  createOpsStaticServer,
};
