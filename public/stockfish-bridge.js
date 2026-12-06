// Web Worker bridge for Stockfish 19 Lite Single (.js + .wasm)
// Handles instantiating the .wasm_ee4f115b.txt binary even when served with text/plain MIME type.
(function () {
  var origInstantiateStreaming = WebAssembly.instantiateStreaming;
  WebAssembly.instantiateStreaming = async function (source, importObject) {
    try {
      var res = await Promise.resolve(source);
      var ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
      if (ct.includes('application/wasm') && typeof origInstantiateStreaming === 'function') {
        return await origInstantiateStreaming(res, importObject);
      }
      var buf = await res.arrayBuffer();
      return await WebAssembly.instantiate(buf, importObject);
    } catch (err) {
      var fallbackRes = await fetch('/assets/aistudio/stockfish-19-lite-single.wasm_ee4f115b.txt', {
        credentials: 'same-origin',
      });
      var fallbackBuf = await fallbackRes.arrayBuffer();
      return await WebAssembly.instantiate(fallbackBuf, importObject);
    }
  };

  importScripts('/assets/aistudio/stockfish-19-lite-single_ccb130d7.js');
})();
