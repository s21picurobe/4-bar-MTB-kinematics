// Beautiful links, no logic just beauty
function cleanPoints(points, epsilon = 0.001) {
    if (points.length < 2) return points;

    const cleaned = [];

    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const prev = cleaned[cleaned.length - 1];

        if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < epsilon) {
            continue;
        }

        cleaned.push(p);
    }

    if (cleaned.length === 3) {
        const [a, b, c] = cleaned;

        const area = Math.abs(
            (b.x - a.x) * (c.y - a.y) -
            (b.y - a.y) * (c.x - a.x)
        );

        if (area < epsilon) {
            return [a, b];
        }
    }

    return cleaned;
}

// Ensure CCW orientation
function ensureCCW(points) {
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
        const p1 = points[i];
        const p2 = points[(i + 1) % points.length];
        sum += (p2.x - p1.x) * (p2.y + p1.y);
    }
    return sum > 0 ? [...points].reverse() : points;
}

// "Drape over" joints
function convexHull(points) {
    if (points.length <= 3) return points;

    const pts = [...points].sort((a, b) =>
        a.x === b.x ? a.y - b.y : a.x - b.x
    );

    const cross = (o, a, b) =>
        (a.x - o.x) * (b.y - o.y) -
        (a.y - o.y) * (b.x - o.x);

    const lower = [];
    for (const p of pts) {
        while (lower.length >= 2 &&
            cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (upper.length >= 2 &&
            cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    upper.pop();
    lower.pop();

    return lower.concat(upper);
}

// Thick round beautiful links
function roundedOffsetPolygonPath(points, offset) {
    if (points.length < 3) return "";

    const path = [];

    for (let i = 0; i < points.length; i++) {
        const p0 = points[(i - 1 + points.length) % points.length];
        const p1 = points[i];
        const p2 = points[(i + 1) % points.length];

        const v1 = { x: p1.x - p0.x, y: p1.y - p0.y };
        const v2 = { x: p2.x - p1.x, y: p2.y - p1.y };

        const l1 = Math.hypot(v1.x, v1.y);
        const l2 = Math.hypot(v2.x, v2.y);
        if (l1 === 0 || l2 === 0) continue;

        const n1 = { x: v1.x / l1, y: v1.y / l1 };
        const n2 = { x: v2.x / l2, y: v2.y / l2 };

        const o1 = { x: n1.y * offset, y: -n1.x * offset };
        const o2 = { x: n2.y * offset, y: -n2.x * offset };

        const p1a = { x: p1.x + o1.x, y: p1.y + o1.y };
        const p1b = { x: p1.x + o2.x, y: p1.y + o2.y };

        const start = p1a;
        const end = p1b;

        if (i === 0) path.push(`M ${start.x} ${start.y}`);
        else path.push(`L ${start.x} ${start.y}`);

        path.push(`A ${offset} ${offset} 0 0 1 ${end.x} ${end.y}`);
    }

    path.push("Z");
    return path.join(" ");
}


/*function svgSector(cx, cy, r, startRad, endRad) {
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);

    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);

    const delta = Math.abs(endRad - startRad);
    const largeArc = delta > Math.PI ? 1 : 0;

    // sweep = 1 means clockwise, 0 means counter‑clockwise
    const sweep = endRad > startRad ? 1 : 0;

    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} ${sweep} ${x2} ${y2} Z`;
}*/


export function generateLinkGeometry(points, options) {
    if (!points || points.length < 2) return null;

    const {
        width = 0,
        fillColor = "none",
        strokeColor = "none",
        strokeDashArray = "none",
        strokeWidth = 0,
        pointerEvents = "none"
    } = options;

    let pts = cleanPoints(points);
    if (pts.length < 2) return null;


    // 2‑point polyline
    if (pts.length === 2) {
        const [a, b] = pts;

        const w = width;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len === 0) return null;

        // Unit direction
        const ux = dx / len;
        const uy = dy / len;

        // Perpendicular
        const nx = uy;
        const ny = -ux;

        // Offset corners
        const p1 = { x: a.x + nx * w, y: a.y + ny * w }; // left of A
        const p2 = { x: b.x + nx * w, y: b.y + ny * w }; // left of B
        const p3 = { x: b.x - nx * w, y: b.y - ny * w }; // right of B
        const p4 = { x: a.x - nx * w, y: a.y - ny * w }; // right of A

        const sweepA = 1;
        const sweepB = 1;

        const pathD = `
        M ${p1.x} ${p1.y}
        L ${p2.x} ${p2.y}
        A ${w} ${w} 0 0 ${sweepA} ${p3.x} ${p3.y}
        L ${p4.x} ${p4.y}
        A ${w} ${w} 0 0 ${sweepB} ${p1.x} ${p1.y}
        Z
    `;

        return `
        <path d="${pathD}"
            pointer-events="${pointerEvents}"
            fill="${fillColor}"
            stroke="${strokeColor}"
            stroke-width="${strokeWidth}"
            stroke-dasharray=${strokeDashArray}
            stroke-linejoin="round"
            stroke-linecap="round"/>
    `.trim();
    }




    // polygon hull
    pts = convexHull(pts);
    pts = ensureCCW(pts);

    const pathD = roundedOffsetPolygonPath(pts, width);

    return `
        <path d="${pathD}"
            pointer-events="${pointerEvents}"
            fill="${fillColor}"
            stroke="${strokeColor}"
            stroke-width="${strokeWidth}"
            stroke-dasharray=${strokeDashArray}/>
        `.trim();
}

export function projectPointOnSegment({ lineSegment, point }) {
    const vx = lineSegment.x1 - lineSegment.x0;
    const vy = lineSegment.y1 - lineSegment.y0;

    const wx = point.x - lineSegment.x0;
    const wy = point.y - lineSegment.y0;

    const lenSq = vx * vx + vy * vy;

    if (lenSq === 0) {
        return { x: lineSegment.x0, y: lineSegment.y0 };
    }

    let t = (wx * vx + wy * vy) / lenSq;

    t = Math.max(0, Math.min(1, t));

    return {
        x: lineSegment.x0 + t * vx,
        y: lineSegment.y0 + t * vy
    };
}


