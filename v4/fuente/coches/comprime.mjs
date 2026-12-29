// node comprime.mjs <carpeta de salida> <carpeta con node_modules de @gltf-transform/core, extensions, functions y meshoptimizer>
// Se ejecuta en la carpeta donde están los .glb que saca prepara.py
import { createRequire } from "node:module"; import { pathToFileURL } from "node:url"; import { statSync } from "node:fs";
const pide = createRequire(pathToFileURL(process.argv[3] + "/package.json")), trae = n => import(pathToFileURL(pide.resolve(n)).href);
const { NodeIO } = await trae("@gltf-transform/core"), { EXTMeshoptCompression, KHRMeshQuantization } = await trae("@gltf-transform/extensions"), { quantize, reorder, weld } = await trae("@gltf-transform/functions"), { MeshoptEncoder, MeshoptDecoder } = await trae("meshoptimizer");
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
for (const [e, s] of [["utilitario", "turismo"], ["suv", "suv"], ["furgoneta", "furgoneta"]]) {
  const d = await io.read(e + ".glb"); await d.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizationVolume: "scene" }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(process.argv[2] + "/" + s + ".glb", d); console.log(s, (statSync(process.argv[2] + "/" + s + ".glb").size / 1024).toFixed(0), "KB");
}
