// backend/src/modules/ai/context/providerRegistry.js
const providers = {};

const registerContextProvider = (key, fn) => {
  providers[key] = fn;
};

const getRegisteredProviders = () => providers;

module.exports = { registerContextProvider, getRegisteredProviders };
