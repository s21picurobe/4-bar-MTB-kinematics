import { store } from "./store"
import { events } from "./events";
import { preferences } from "../config/preferences";

export const mathUtils = {

    angleFromPointsUndirected(A, B) {
        const vx = B.x - A.x;
        const vy = B.y - A.y;

        let rad = Math.atan2(vy, vx);

        if (rad < 0) rad += Math.PI * 2;

        if (rad > Math.PI) rad -= Math.PI;

        return {
            rad: rad,
            deg: rad * 180 / Math.PI
        };
    },

    getCircleTangents({ c0, r0, c1, r1 }) { // TO DO! is this deprecated????
        const dx = c1.x - c0.x;
        const dy = c1.y - c0.y;
        const d = Math.hypot(dx, dy);

        const base = Math.atan2(dy, dx);
        const results = [];

        function solveFor(D, type) {
            if (D < Math.abs(r0 - d) || D > r0 + d) return;

            const cosA = (r0 * r0 + d * d - D * D) / (2 * r0 * d);
            if (cosA < -1 || cosA > 1) return;

            const A = Math.acos(cosA);

            results.push({ angle: base + A, type });
            results.push({ angle: base - A, type });
        }

        solveFor(r0 + r1, "external");
        solveFor(Math.abs(r0 - r1), "internal");

        return results; // up to 4 angles
    },

    lineIntersect(a1, a2, b1, b2) {
        const dx1 = a2.x - a1.x;
        const dy1 = a2.y - a1.y;
        const dx2 = b2.x - b1.x;
        const dy2 = b2.y - b1.y;

        const denominator = dx1 * dy2 - dy1 * dx2;
        if (Math.abs(denominator) < 1e-9) return null; // parallel?

        const dx3 = b1.x - a1.x;
        const dy3 = b1.y - a1.y;

        const t = (dx3 * dy2 - dy3 * dx2) / denominator;

        return {
            x: a1.x + t * dx1,
            y: a1.y + t * dy1
        };
    },

    outerTangents(ax, ay, ar, bx, by, br) {
        const dx = bx - ax;
        const dy = by - ay;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < 1e-9) return [];

        const slopeT = (ar - br) / d; //cos

        if ((slopeT * slopeT) > 1) return [];

        const _slopeT = Math.sqrt(Math.max(0, 1 - slopeT *  slopeT)); // sin

        const result = [];

        for (const side of [-1, 1]) {
            const nx = (dx * slopeT - side * dy * _slopeT) / d;
            const ny = (dy * slopeT + side * dx * _slopeT) / d;

            // walk from center along normal by radius to reach tangent point
            const Ax = ax + ar * nx;
            const Ay = ay + ar * ny;

            const Bx = bx + br * nx;
            const By = by + br * ny;

            result.push({
                A: { x: Ax, y: Ay },
                B: { x: Bx, y: By }
            });
        }

        return result;
    },


    horizontalChainline(ax, ay, ar, bx, by, br) {
        const tangents = this.outerTangents(ax, ay, ar, bx, by, br);
        if (tangents[0].A.y < tangents[1].A.y) {
            return tangents[0];
        } else {
            return tangents[1];
        }
    },


    verticalChainline(ax, ay, ar, bx, by, br) {
        const tangents = this.outerTangents(ax, ay, ar, bx, by, br);
        if (tangents[0].A.x > tangents[1].A.x) {
            return tangents[0];
        } else {
            return tangents[1];
        }
    }



};