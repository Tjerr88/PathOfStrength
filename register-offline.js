if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", {updateViaCache: "none"}).catch(error => {
      console.warn("Offline installation could not finish.", error);
    });
  });
}
