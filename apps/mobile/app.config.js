module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra || {}),
    eas: {
      ...((config.extra && config.extra.eas) || {}),
      projectId: process.env.EXPO_PROJECT_ID ||
        ((config.extra && config.extra.eas && config.extra.eas.projectId) || undefined),
    },
  },
});
