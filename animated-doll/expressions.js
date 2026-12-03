import {asset} from './assets.js';
import { expressionRegions } from './expressions/regions.js';
import { createExpressionCycle } from './expression-cycle.js';

export function mountExpressions(doll) {
  const overlay = document.createElementNS('http://www.w3.org/2000/svg','svg');
  overlay.setAttribute('class','doll-expression');
  overlay.setAttribute('viewBox','0 0 1800 2294');
  overlay.setAttribute('aria-hidden','true');
  const assets = Object.entries(expressionRegions).map(([key,[x,y,width,height]]) => {
    const src = asset("expressions/" + key);
    const preload = new Image();preload.src = src;
    const layer = document.createElementNS('http://www.w3.org/2000/svg','image');
    for (const [name,value] of Object.entries({href:src,x,y,width,height,'data-expression-layer':key})) {
      layer.setAttribute(name,value);
    }
    layer.style.display = 'none';
    overlay.append(layer);
    return {key,layer,ready:preload.decode()};
  });
  doll.element.insertBefore(overlay,doll.element.querySelector('.gaze-overlay'));
  const cycle = createExpressionCycle({
    render(layers) {
      for (const {key,layer} of assets) {
        const display = layers.includes(key) ? '' : 'none';
        if (layer.style.display !== display) layer.style.display = display;
      }
    }
  });
  return {cycle, ready: Promise.all(assets.map(a => a.ready))};
}
