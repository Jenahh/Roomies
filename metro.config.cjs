const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const enhanceMiddleware = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhanceMiddleware(middleware, server);
  return (request, response, done) => {
    if (request.url !== '/api/presentation/login') return next(request, response, done);
    const { host, origin } = request.headers;
    if (origin && origin !== `http://${host}` && origin !== `https://${host}`) {
      response.writeHead(403).end();
      return;
    }
    import('./scripts/presentation-demo.mjs')
      .then(({ handlePresentationLogin }) => handlePresentationLogin(request, response))
      .catch(() => response.writeHead(500).end());
  };
};

module.exports = config;
