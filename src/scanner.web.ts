import { prepareZXingModule } from 'barcode-detector/ponyfill'

// Serve the decoder alongside the application, including during offline rehearsals.
prepareZXingModule({
  overrides: {
    locateFile: (path, prefix) => (path.endsWith('.wasm') ? '/zxing_reader.wasm' : prefix + path),
  },
})
