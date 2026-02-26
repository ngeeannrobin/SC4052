// ============================================================
// Fat-Tree Topology Visualizer with Bisection Analysis
// Shows network partition and counts inter-partition links
// ============================================================

// ---- CONFIG ----
let conf = { depth: 3, width: 8 };
let inputDepth, inputWidth, btnRedraw, btnClear, btnBisect;

// ---- DRAWING DATA ----
let linePositions = [];
let cableSegments = [];
let podRects = [];
let hostCircles = [];
let hostCables = [];

// ---- BISECTION STATE ----
let bisectionMode = false;
let bisectionCuts = new Set();
let numCuts = 0;

// ---- LAYOUT CONSTANTS ----
const PADG = 75;
const PADI = 50;
const HLINE = 70;
const HHOST = 50;
const PODW = 16;
const PODH = 16;
const HOSTR = 5;
const HOSTGAP = 16;

// Uncomment for parameters with large host counts
// const HOSTR = 1;
// const HOSTGAP = 2;



// ---- COLOURS ----
const COL_BG = [250, 250, 252];
const COL_CABLE = [90, 100, 100];
const COL_CABLE_HI = [255, 100, 100];
const COL_POD = [41, 98, 255];
const COL_HOST = [100, 100, 100];
const COL_HOST_SELECTED = [255, 165, 0];
const COL_PATH = [50, 205, 50];
const COL_PARTITION_TOP = [100, 150, 255];
const COL_PARTITION_BOTTOM = [255, 150, 100];
const COL_CUT = [255, 0, 0];

// ---- INTERACTION ----
let hoveredSwitch = null;
let hoveredHost = null;
let selectedItems = [];

// ---- CANVAS ORIGIN ----
let originX = 0, originY = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  textAlign(CENTER, CENTER);
  textFont("monospace");

  let uy = 10;
  createElement("label", "depth:").position(10, uy).style("font", "13px monospace");
  inputDepth = createInput(str(conf.depth));
  inputDepth.position(62, uy).size(30).style("font", "13px monospace");

  createElement("label", "width:").position(105, uy).style("font", "13px monospace");
  inputWidth = createInput(str(conf.width));
  inputWidth.position(190, uy).size(30).style("font", "13px monospace");

  btnRedraw = createButton("Draw");
  btnRedraw.position(235, uy).style("font", "13px monospace");
  btnRedraw.mousePressed(onRedraw);

  btnClear = createButton("Clear Selection");
  btnClear.position(285, uy).style("font", "13px monospace");
  btnClear.mousePressed(clearSelection);

  btnBisect = createButton("Bisect Network");
  btnBisect.position(400, uy).style("font", "13px monospace");
  btnBisect.mousePressed(toggleBisection);

  rebuildTopology();
}

function onRedraw() {
  let d = int(inputDepth.value());
  let w = int(inputWidth.value());
  if (d > 0 && w >= 2 && w % 2 === 0) {
    conf.depth = d;
    conf.width = w;
    clearSelection();
    bisectionMode = false;
    rebuildTopology();
  }
}

function clearSelection() {
  selectedItems = [];
}

function toggleBisection() {
  bisectionMode = !bisectionMode;
  if (bisectionMode) {
    computeBisection();
    btnBisect.html("Hide Bisection");
  } else {
    btnBisect.html("Bisect Network");
  }
}

function computeBisection() {
  bisectionCuts = new Set();
  numCuts = 0;
  let k = Math.floor(conf.width / 2);
  let depth = conf.depth;
  
  if (linePositions.length > 0 && linePositions[0].length > 0) {
    let corePositions = linePositions[0];
    let midX = 0; 
    
    for (let i = 0; i < cableSegments.length; i++) {
      let c = cableSegments[i];

      let parent_partition = getPartition(c.fatherLayer, c.fatherIdx, c.fatherY, midX);
      let child_partition = getPartition(c.childLayer, c.childIdx, c.childY, midX);
      
      if (parent_partition !== child_partition) {
        bisectionCuts.add(`cable_${i}`);
        numCuts++;
      }
    }
  }
}

function getPartition(layer, idx, y, midX) {
  if (abs(y) < 1) {
    let x = linePositions[layer][idx];
    return x < midX ? 1 : 2;
  } 
  return y > 0 ? 1 : 2;
}

// ============================================================
// TOPOLOGY CONSTRUCTION (same as before)
// ============================================================
function rebuildTopology() {
  let depth = conf.depth;
  let ww = conf.width;
  let k = Math.floor(ww / 2);

  linePositions = [];
  cableSegments = [];
  podRects = [];
  hostCircles = [];
  hostCables = [];

  let kexp = (n) => Math.pow(k, n);

  if (kexp(depth - 1) > 1500 || depth <= 0 || k <= 0) return;

  let canvasW = kexp(depth - 1) * PADG + 200;
  let canvasH = 2 * depth * HLINE + 2 * HHOST + 60;
  resizeCanvas(max(canvasW, windowWidth), max(canvasH, windowHeight));
  originX = canvasW / 2;
  originY = canvasH / 2;

  function podPositionsAt(d) {
    let ret = [];
    let ngroup = kexp(d);
    let pergroup = kexp(depth - 1 - d);
    let wgroup = pergroup * PADG;
    let wgroups = wgroup * (ngroup - 1);
    let offset = -wgroups / 2;

    for (let i = 0; i < ngroup; i++) {
      let wpods = pergroup * PADI;
      let goffset = wgroup * i - wpods / 2;
      for (let j = 0; j < pergroup; j++) {
        ret.push(offset + goffset + PADI * j);
      }
    }
    return ret;
  }

  for (let i = 0; i < depth; i++) {
    linePositions[i] = podPositionsAt(i);
  }

  function computeLinePods(d, list1, list2, y1, y2) {
    let pergroup = kexp(depth - 1 - d);
    let ngroup = kexp(d);
    let perbundle = pergroup / k;

    for (let i = 0; i < ngroup; i++) {
      let off = pergroup * i;
      for (let j = 0; j < k; j++) {
        let boff = perbundle * j;
        for (let t = 0; t < perbundle; t++) {
          let ichild = off + boff + t;
          for (let dd = 0; dd < k; dd++) {
            let ifather = off + perbundle * dd + t;
            cableSegments.push({
              x1: list1[ifather], y1: y1,
              x2: list2[ichild], y2: y2,
              fatherLayer: d, fatherIdx: ifather, fatherY: y1,
              childLayer: d + 1, childIdx: ichild, childY: y2
            });
          }
        }
      }
    }
  }

  for (let i = 0; i < depth - 1; i++) {
    computeLinePods(i, linePositions[i], linePositions[i + 1],
                    i * HLINE, (i + 1) * HLINE);
    computeLinePods(i, linePositions[i], linePositions[i + 1],
                    -i * HLINE, -(i + 1) * HLINE);
  }

  for (let i = 0; i < depth; i++) {
    if (i === 0) {
      for (let j = 0; j < linePositions[0].length; j++) {
        podRects.push({ x: linePositions[0][j], y: 0, layer: 0, idx: j });
      }
    } else {
      for (let j = 0; j < linePositions[i].length; j++) {
        podRects.push({ x: linePositions[i][j], y: i * HLINE, layer: i, idx: j });
        podRects.push({ x: linePositions[i][j], y: -i * HLINE, layer: i, idx: j });
      }
    }
  }

  let hostIdx = 0;
  function computeHosts(list, y, direction) {
    let isUpper = direction > 0;
    let hostsPerSwitch = k;
    
    for (let i = 0; i < list.length; i++) {
      let offsets = [];
      
      if (hostsPerSwitch === 1) {
        offsets = [0];
      } else if (hostsPerSwitch === 2) {
        offsets = [-HOSTGAP/2, HOSTGAP/2];
      } else {
        let totalWidth = (hostsPerSwitch - 1) * HOSTGAP;
        let startOffset = -totalWidth / 2;
        for (let h = 0; h < hostsPerSwitch; h++) {
          offsets.push(startOffset + h * HOSTGAP);
        }
      }

      for (let dx of offsets) {
        let cx = list[i] + dx;
        let cy = y + HHOST * direction;
        hostCircles.push({ 
          cx, cy, 
          edgeSwitchIdx: i, 
          isUpper, 
          hostIdx: hostIdx 
        });
        hostCables.push({ 
          x1: list[i], y1: y, 
          x2: cx, y2: cy, 
          hostIdx: hostIdx 
        });
        hostIdx++;
      }
    }
  }

  computeHosts(linePositions[depth - 1], (depth - 1) * HLINE, 1);
  computeHosts(linePositions[depth - 1], -(depth - 1) * HLINE, -1);
}

// ============================================================
// PATH FINDING
// ============================================================
function findAllShortestPaths(item1, item2) {
  if (!item1 || !item2) return null;
  
  let type1 = item1.type;
  let type2 = item2.type;
  
  if (type1 === 'host' && type2 === 'host') {
    return findHostToHostPaths(item1, item2);
  }
  
  if ((type1 === 'host' && type2 === 'switch') || (type1 === 'switch' && type2 === 'host')) {
    let host = type1 === 'host' ? item1 : item2;
    let sw = type1 === 'switch' ? item1 : item2;
    return findHostToSwitchPaths(host, sw);
  }
  
  if (type1 === 'switch' && type2 === 'switch') {
    return findSwitchToSwitchPaths(item1, item2);
  }
  
  return null;
}

function findHostToHostPaths(host1, host2) {
  let depth = conf.depth;
  
  if (host1.hostIdx === host2.hostIdx) return { paths: [], cables: new Set() };
  
  if (host1.edgeSwitchIdx === host2.edgeSwitchIdx && host1.isUpper === host2.isUpper) {
    let cables = new Set();
    for (let i = 0; i < hostCables.length; i++) {
      let hc = hostCables[i];
      if (hc.hostIdx === host1.hostIdx || hc.hostIdx === host2.hostIdx) {
        cables.add(`host_${i}`);
      }
    }
    return { 
      paths: [{ hops: 2 }], 
      cables,
      numPaths: 1,
      hops: 2
    };
  }
  
  let edge1 = host1.edgeSwitchIdx;
  let edge2 = host2.edgeSwitchIdx;
  let layer = depth - 1;
  
  let y1 = host1.isUpper ? (depth - 1) * HLINE : -(depth - 1) * HLINE;
  let y2 = host2.isUpper ? (depth - 1) * HLINE : -(depth - 1) * HLINE;
  
  let ancestors1 = buildAncestorTree(layer, edge1, y1);
  let ancestors2 = buildAncestorTree(layer, edge2, y2);
  
  let completePaths = [];
  let minHops = Infinity;
  
  for (let checkLayer = layer - 1; checkLayer >= 0; checkLayer--) {
    let foundAtThisLayer = false;
    
    let pathsToLayer1 = ancestors1.filter(p => p.ancestorLayer === checkLayer);
    let pathsToLayer2 = ancestors2.filter(p => p.ancestorLayer === checkLayer);
    
    for (let p1 of pathsToLayer1) {
      for (let p2 of pathsToLayer2) {
        if (p1.ancestorIdx === p2.ancestorIdx && abs(p1.ancestorY - p2.ancestorY) < 1) {
          foundAtThisLayer = true;
          let totalHops = p1.path.length + p2.path.length - 1;
          let allCables = new Set();
          
          for (let i = 0; i < hostCables.length; i++) {
            if (hostCables[i].hostIdx === host1.hostIdx || 
                hostCables[i].hostIdx === host2.hostIdx) {
              allCables.add(`host_${i}`);
            }
          }
          
          for (let c of [...p1.cables, ...p2.cables]) {
            let idx = cableSegments.indexOf(c);
            if (idx >= 0) allCables.add(`cable_${idx}`);
          }
          
          completePaths.push({
            hops: totalHops,
            cables: allCables
          });
          
          minHops = min(minHops, totalHops);
        }
      }
    }
    
    if (foundAtThisLayer) break;
  }
  
  let shortestPaths = completePaths.filter(p => p.hops === minHops);
  if (shortestPaths.length === 0) return null;
  
  let allShortestCables = new Set();
  for (let p of shortestPaths) {
    for (let c of p.cables) {
      allShortestCables.add(c);
    }
  }
  
  return {
    paths: shortestPaths,
    cables: allShortestCables,
    numPaths: shortestPaths.length,
    hops: minHops
  };
}

function buildAncestorTree(startLayer, startIdx, startY) {
  let ancestors = [];
  
  function exploreAncestors(layer, idx, y, pathSoFar, cablesSoFar) {
    ancestors.push({
      ancestorLayer: layer,
      ancestorIdx: idx,
      ancestorY: y,
      path: pathSoFar,
      cables: cablesSoFar
    });
    
    if (layer > 0) {
      let parents = getParentSwitches(layer, idx, y);
      for (let p of parents) {
        exploreAncestors(
          p.layer, p.idx, p.y,
          [...pathSoFar, { layer: p.layer, idx: p.idx, y: p.y }],
          [...cablesSoFar, p.cable]
        );
      }
    }
  }
  
  exploreAncestors(startLayer, startIdx, startY, 
                  [{ layer: startLayer, idx: startIdx, y: startY }], 
                  []);
  
  return ancestors;
}

function getParentSwitches(layerIdx, switchIdx, y) {
  let parents = [];
  for (let c of cableSegments) {
    if (c.childLayer === layerIdx && 
        c.childIdx === switchIdx && 
        abs(c.childY - y) < 1) {
      parents.push({ 
        layer: c.fatherLayer, 
        idx: c.fatherIdx, 
        y: c.fatherY,
        cable: c
      });
    }
  }
  return parents;
}

function findHostToSwitchPaths(host, sw) {
  let depth = conf.depth;
  let layer = depth - 1;
  
  let hostY = host.isUpper ? (depth - 1) * HLINE : -(depth - 1) * HLINE;
  
  if (sw.layer === layer && sw.idx === host.edgeSwitchIdx && abs(sw.y - hostY) < 1) {
    let cables = new Set();
    for (let i = 0; i < hostCables.length; i++) {
      if (hostCables[i].hostIdx === host.hostIdx) {
        cables.add(`host_${i}`);
      }
    }
    return {
      paths: [{ hops: 1 }],
      cables,
      numPaths: 1,
      hops: 1
    };
  }
  
  let ancestors = buildAncestorTree(layer, host.edgeSwitchIdx, hostY);
  
  let validPaths = [];
  let minHops = Infinity;
  
  for (let a of ancestors) {
    if (a.ancestorLayer === sw.layer && a.ancestorIdx === sw.idx && abs(a.ancestorY - sw.y) < 1) {
      let allCables = new Set();
      
      for (let j = 0; j < hostCables.length; j++) {
        if (hostCables[j].hostIdx === host.hostIdx) {
          allCables.add(`host_${j}`);
        }
      }
      
      for (let c of a.cables) {
        let idx = cableSegments.indexOf(c);
        if (idx >= 0) allCables.add(`cable_${idx}`);
      }
      
      validPaths.push({
        hops: a.path.length,
        cables: allCables
      });
      
      minHops = min(minHops, a.path.length);
    }
  }
  
  if (validPaths.length === 0) return null;
  
  let shortestPaths = validPaths.filter(p => p.hops === minHops);
  let allShortestCables = new Set();
  for (let p of shortestPaths) {
    for (let c of p.cables) {
      allShortestCables.add(c);
    }
  }
  
  return {
    paths: shortestPaths,
    cables: allShortestCables,
    numPaths: shortestPaths.length,
    hops: minHops
  };
}

function findSwitchToSwitchPaths(sw1, sw2) {
  if (sw1.layer === sw2.layer && sw1.idx === sw2.idx && abs(sw1.y - sw2.y) < 1) {
    return { paths: [], cables: new Set(), numPaths: 0, hops: 0 };
  }
  
  let ancestors1 = buildAncestorTree(sw1.layer, sw1.idx, sw1.y);
  let ancestors2 = buildAncestorTree(sw2.layer, sw2.idx, sw2.y);
  
  let completePaths = [];
  let minHops = Infinity;
  
  for (let checkLayer = max(sw1.layer, sw2.layer) - 1; checkLayer >= 0; checkLayer--) {
    let foundAtThisLayer = false;
    
    let pathsToLayer1 = ancestors1.filter(a => a.ancestorLayer === checkLayer);
    let pathsToLayer2 = ancestors2.filter(a => a.ancestorLayer === checkLayer);
    
    for (let a1 of pathsToLayer1) {
      for (let a2 of pathsToLayer2) {
        if (a1.ancestorIdx === a2.ancestorIdx && abs(a1.ancestorY - a2.ancestorY) < 1) {
          foundAtThisLayer = true;
          let totalHops = a1.path.length + a2.path.length - 1;
          let allCables = new Set();
          
          for (let c of [...a1.cables, ...a2.cables]) {
            let idx = cableSegments.indexOf(c);
            if (idx >= 0) allCables.add(`cable_${idx}`);
          }
          
          completePaths.push({
            hops: totalHops,
            cables: allCables
          });
          
          minHops = min(minHops, totalHops);
        }
      }
    }
    
    if (foundAtThisLayer) break;
  }
  
  if (completePaths.length === 0) return null;
  
  let shortestPaths = completePaths.filter(p => p.hops === minHops);
  let allShortestCables = new Set();
  for (let p of shortestPaths) {
    for (let c of p.cables) {
      allShortestCables.add(c);
    }
  }
  
  return {
    paths: shortestPaths,
    cables: allShortestCables,
    numPaths: shortestPaths.length,
    hops: minHops
  };
}

// ============================================================
// DRAWING
// ============================================================
function draw() {
  background(COL_BG);

  push();
  translate(originX, originY);

  let mx = mouseX - originX;
  let my = mouseY - originY;
  hoveredSwitch = null;
  hoveredHost = null;

  for (let p of podRects) {
    if (abs(mx - p.x) < PODW + 2 && abs(my - p.y) < PODH + 2) {
      hoveredSwitch = p;
      break;
    }
  }

  if (!hoveredSwitch) {
    for (let h of hostCircles) {
      if (dist(mx, my, h.cx, h.cy) < HOSTR + 3) {
        hoveredHost = h;
        break;
      }
    }
  }

  let hiCables = null;
  let pathInfo = null;
  let highlightMode = 'none';
  
  if (bisectionMode) {
    highlightMode = 'bisection';
    hiCables = bisectionCuts;
  } else if (selectedItems.length === 2) {
    pathInfo = findAllShortestPaths(selectedItems[0], selectedItems[1]);
    if (pathInfo) {
      hiCables = pathInfo.cables;
      highlightMode = 'path';
    }
  } else if (hoveredSwitch && !hoveredHost) {
    hiCables = new Set();
    highlightMode = 'switch';
    let hs = hoveredSwitch;
    for (let i = 0; i < cableSegments.length; i++) {
      let c = cableSegments[i];
      let matchF = c.fatherLayer === hs.layer &&
                   c.fatherIdx === hs.idx &&
                   abs(c.fatherY - hs.y) < 1;
      let matchC = c.childLayer === hs.layer &&
                   c.childIdx === hs.idx &&
                   abs(c.childY - hs.y) < 1;
      if (matchF || matchC) hiCables.add(`cable_${i}`);
    }
  }

  // Draw cables
  for (let i = 0; i < cableSegments.length; i++) {
    let c = cableSegments[i];
    let isHighlighted = hiCables && hiCables.has(`cable_${i}`);
    
    if (highlightMode === 'bisection') {
      if (isHighlighted) {
        stroke(COL_CUT[0], COL_CUT[1], COL_CUT[2], 5);
        strokeWeight(2);
      } else {
        stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 255);
        strokeWeight(0.5);
      }
    } else if (highlightMode === 'path') {
      if (isHighlighted) {
        stroke(COL_PATH[0], COL_PATH[1], COL_PATH[2], 230);
        strokeWeight(2);
      } else {
        stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 25);
        strokeWeight(0.5);
      }
    } else if (highlightMode === 'switch') {
      if (isHighlighted) {
        stroke(COL_CABLE_HI[0], COL_CABLE_HI[1], COL_CABLE_HI[2], 220);
        strokeWeight(1.5);
      } else {
        stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 35);
        strokeWeight(0.5);
      }
    } else {
      stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 140);
      strokeWeight(1);
    }
    line(c.x1, c.y1, c.x2, c.y2);
  }

  // Draw host cables
  for (let i = 0; i < hostCables.length; i++) {
    let hc = hostCables[i];
    let isHighlighted = hiCables && hiCables.has(`host_${i}`);
    
    if (highlightMode === 'bisection') {
      stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 40);
      strokeWeight(0.5);
    } else if (highlightMode === 'path') {
      if (isHighlighted) {
        stroke(COL_PATH[0], COL_PATH[1], COL_PATH[2], 230);
        strokeWeight(2);
      } else {
        stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 25);
        strokeWeight(0.5);
      }
    } else if (highlightMode === 'switch') {
      if (isHighlighted) {
        stroke(COL_CABLE_HI[0], COL_CABLE_HI[1], COL_CABLE_HI[2], 220);
        strokeWeight(1.5);
      } else {
        stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 35);
        strokeWeight(0.5);
      }
    } else {
      stroke(COL_CABLE[0], COL_CABLE[1], COL_CABLE[2], 140);
      strokeWeight(1);
    }
    line(hc.x1, hc.y1, hc.x2, hc.y2);
  }

  // Draw switches
  for (let p of podRects) {
    let isHovered = hoveredSwitch && hoveredSwitch === p;
    let isSelected = selectedItems.some(item => 
      item.type === 'switch' && item.layer === p.layer && 
      item.idx === p.idx && abs(item.y - p.y) < 1
    );
    
    strokeWeight(1);
    
    if (bisectionMode) {
      // Color by partition
      let partition = getPartition(p.layer, p.idx, p.y, 0);
      if (partition === 1) {
        fill(COL_PARTITION_TOP[0], COL_PARTITION_TOP[1], COL_PARTITION_TOP[2], 200);
        stroke(COL_PARTITION_TOP);
      } else {
        fill(COL_PARTITION_BOTTOM[0], COL_PARTITION_BOTTOM[1], COL_PARTITION_BOTTOM[2], 200);
        stroke(COL_PARTITION_BOTTOM);
      }
    } else if (isSelected) {
      fill(COL_HOST_SELECTED);
      stroke(COL_HOST_SELECTED);
      strokeWeight(2);
    } else if (isHovered) {
      fill(COL_CABLE_HI);
      stroke(COL_CABLE_HI);
    } else if (highlightMode === 'path' || highlightMode === 'switch') {
      fill(COL_POD[0], COL_POD[1], COL_POD[2], 50);
      stroke(COL_POD[0], COL_POD[1], COL_POD[2], 50);
    } else {
      fill(COL_POD);
      stroke(COL_POD);
    }
    rect(p.x, p.y, PODW, PODH);
  }

  // Draw hosts
  for (let h of hostCircles) {
    let isSelected = selectedItems.some(item => 
      item.type === 'host' && item.hostIdx === h.hostIdx
    );
    let isHovered = hoveredHost && hoveredHost.hostIdx === h.hostIdx;
    
    if (bisectionMode) {
      // Color by partition
      let partition = h.isUpper ? 1 : 2;
      if (partition === 1) {
        fill(COL_PARTITION_TOP);
        stroke(COL_PARTITION_TOP);
      } else {
        fill(COL_PARTITION_BOTTOM);
        stroke(COL_PARTITION_BOTTOM);
      }
      strokeWeight(1);
    } else if (isSelected) {
      fill(COL_HOST_SELECTED);
      strokeWeight(2);
      stroke(COL_HOST_SELECTED);
    } else if (isHovered) {
      fill(COL_HOST_SELECTED[0], COL_HOST_SELECTED[1], COL_HOST_SELECTED[2], 150);
      strokeWeight(1.5);
      stroke(COL_HOST_SELECTED);
    } else if (highlightMode === 'path' || highlightMode === 'switch') {
      fill(COL_HOST[0], COL_HOST[1], COL_HOST[2], 50);
      noStroke();
    } else {
      fill(COL_HOST);
      noStroke();
    }
    ellipse(h.cx, h.cy, HOSTR * 2, HOSTR * 2);
  }

  pop();

  drawStats(pathInfo);
  drawLayerLabels();
  if (!bisectionMode) {
    drawCursorHint();
  }
}

// ============================================================
// UI HELPERS
// ============================================================
function drawStats(pathInfo) {
  let d = conf.depth;
  let k = Math.floor(conf.width / 2);
  if (d <= 0 || k <= 0) return;

  let line = Math.pow(k, d - 1);
  let nhost = 2 * line * k;
  let nswitch = (2 * d - 1) * line;
  let ncable = 2 * d * k * line;

  noStroke();
  fill(255, 255, 255, 220);
  rectMode(CENTER);
  
  let statsText = `hosts: ${fmt(nhost)}   switches: ${fmt(nswitch)}   cables: ${fmt(ncable)}   depth: ${d}   k: ${k}`;
  
  if (bisectionMode) {
    statsText += `   |   BISECTION: ${numCuts} cuts`;
  } else if (pathInfo && pathInfo.numPaths > 0) {
    let pathType = '';
    if (selectedItems.length === 2) {
      let t1 = selectedItems[0].type;
      let t2 = selectedItems[1].type;
      if (t1 === 'host' && t2 === 'host') pathType = 'Host→Host';
      else if (t1 === 'host' && t2 === 'switch') pathType = 'Host→Switch';
      else if (t1 === 'switch' && t2 === 'host') pathType = 'Switch→Host';
      else if (t1 === 'switch' && t2 === 'switch') pathType = 'Switch→Switch';
    }
    statsText += `   |   ${pathType}: ${pathInfo.numPaths} path${pathInfo.numPaths > 1 ? 's' : ''} (${pathInfo.hops} hop${pathInfo.hops > 1 ? 's' : ''})`;
  }
  
  rect(width / 2, 52, statsText.length * 7 + 40, 22, 6);

  fill(50);
  textSize(12);
  textAlign(CENTER, CENTER);
  text(statsText, width / 2, 52);
}

function drawCursorHint() {
  let hoverItem = null;
  let itemType = '';
  let itemLabel = '';
  
  if (hoveredHost) {
    hoverItem = hoveredHost;
    itemType = 'host';
    itemLabel = 'host';
  } else if (hoveredSwitch) {
    hoverItem = hoveredSwitch;
    itemType = 'switch';
    let layerName = hoveredSwitch.layer === 0 ? 'Core' : `L${hoveredSwitch.layer}`;
    itemLabel = `${layerName} switch`;
  }
  
  if (hoverItem) {
    cursor(HAND);
    
    let isSelected = false;
    if (itemType === 'host') {
      isSelected = selectedItems.some(item => 
        item.type === 'host' && item.hostIdx === hoverItem.hostIdx
      );
    } else if (itemType === 'switch') {
      isSelected = selectedItems.some(item => 
        item.type === 'switch' && item.layer === hoverItem.layer && 
        item.idx === hoverItem.idx && abs(item.y - hoverItem.y) < 1
      );
    }
    
    push();
    noStroke();
    fill(50, 50, 50, 230);
    rectMode(CORNER);
    let txt = isSelected
      ? `Click to deselect ${itemLabel}` 
      : `Click to select ${itemLabel} (${selectedItems.length}/2)`;
    let tw = textWidth(txt) + 16;
    rect(mouseX + 10, mouseY - 25, tw, 20, 4);
    
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(11);
    text(txt, mouseX + 18, mouseY - 15);
    pop();
  } else {
    cursor(ARROW);
  }
}

function drawLayerLabels() {
  let d = conf.depth;
  if (d <= 0) return;

  push();
  translate(14, originY);
  noStroke();
  fill(100);
  textAlign(LEFT, CENTER);
  textSize(10);

  text("Core", 0, 0);
  for (let i = 1; i < d; i++) {
    text("L" + i, 0, i * HLINE);
    text("L" + i, 0, -i * HLINE);
  }
  text("Hosts", 0, (d - 1) * HLINE + HHOST);
  text("Hosts", 0, -((d - 1) * HLINE + HHOST));
  pop();
}

function mousePressed() {
  if (bisectionMode) return; // Disable selection in bisection mode
  
  let clickedItem = null;
  
  if (hoveredHost) {
    clickedItem = { ...hoveredHost, type: 'host' };
  } else if (hoveredSwitch) {
    clickedItem = { ...hoveredSwitch, type: 'switch' };
  }
  
  if (clickedItem) {
    let existingIdx = -1;
    
    if (clickedItem.type === 'host') {
      existingIdx = selectedItems.findIndex(item => 
        item.type === 'host' && item.hostIdx === clickedItem.hostIdx
      );
    } else if (clickedItem.type === 'switch') {
      existingIdx = selectedItems.findIndex(item => 
        item.type === 'switch' && item.layer === clickedItem.layer && 
        item.idx === clickedItem.idx && abs(item.y - clickedItem.y) < 1
      );
    }
    
    if (existingIdx >= 0) {
      selectedItems.splice(existingIdx, 1);
    } else {
      if (selectedItems.length >= 2) {
        selectedItems.shift();
      }
      selectedItems.push(clickedItem);
    }
  }
}

function fmt(x) {
  return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function windowResized() {
  rebuildTopology();
}