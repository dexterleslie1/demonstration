(function () {
  if (typeof globalThis === "undefined") {
    window.globalThis = window;
  }

  if (typeof Promise.allSettled !== "function") {
    Promise.allSettled = function (promises) {
      return Promise.all(
        Array.prototype.map.call(promises, function (promise) {
          return Promise.resolve(promise).then(
            function (value) {
              return { status: "fulfilled", value: value };
            },
            function (reason) {
              return { status: "rejected", reason: reason };
            },
          );
        }),
      );
    };
  }
})();
