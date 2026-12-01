export default {
  test: {
    setupFiles: ["./tests/setup.js"],
    testTimeout: 30000,
    hookTimeout: 120000, // first run downloads a MongoDB binary
    fileParallelism: false,
  },
};
