import {getDocument, GlobalWorkerOptions} from '/pdf/pdf.min.mjs';
GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';
export function openPDF(source) {
  return getDocument({...source, isEvalSupported:false, cMapUrl:'/pdf/cmaps/',cMapPacked:true,
    standardFontDataUrl:'/pdf/standard_fonts/',wasmUrl:'/pdf/wasm/'}).promise;
}
export async function paint(page,width) {
  const canvas=document.createElement('canvas');
  const base=page.getViewport({scale:1});
  const scale=Math.min(width/base.width,Math.sqrt(6000000/(base.width*base.height)),4096/base.height);
  const viewport=page.getViewport({scale});
  canvas.width=Math.ceil(viewport.width);
  canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  return canvas;
}
