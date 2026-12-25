if (typeof WeakRef === "undefined") {
  window.WeakRef = function WeakRef(target) {
    if (!(this instanceof WeakRef)) {
      throw new TypeError("Constructor WeakRef requires 'new'");
    }
    this._target = target;
  };
  WeakRef.prototype.deref = function deref() {
    return this._target;
  };
}

if (typeof FinalizationRegistry === "undefined") {
  window.FinalizationRegistry = function FinalizationRegistry() {
    if (!(this instanceof FinalizationRegistry)) {
      throw new TypeError("Constructor FinalizationRegistry requires 'new'");
    }
  };
  FinalizationRegistry.prototype.register = function register() {};
  FinalizationRegistry.prototype.unregister = function unregister() {
    return false;
  };
}
