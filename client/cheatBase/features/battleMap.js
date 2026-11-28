import { cheatBase } from '..';
import { find } from '../../shared/utils';

// 2026-11-29: robust structural scanning for minified builds
// Test-stand probe data:
//   world.pyx_1.r77_1.x38_1 [4096, 7000, 2000, 1, 0, 3, 10, -0.001, 0.0001] = map grid params
//   world.pyx_1.r77_1.r3a_1 [0,0,0,0,0,0,0,0,0] = origin
//   world.pyx_1.r77_1.x3b_1 [1,0,0,0,1,0,0,0,1] = rotation (identity)

class BattleMap {
    _getWorld = () => cheatBase.battleClasses?.world;

    // Scan for a 3D map dimensions object: 3+ values in range [100, 50000], similar magnitude
    _findMapDims = () => {
        const w = this._getWorld();
        if (!w) return null;

        const queue = [w];
        let budget = 5000;
        let best = null;
        let bestScore = 0;

        while (queue.length && budget > 0) {
            const obj = queue.shift();
            budget--;
            if (!obj || typeof obj !== 'object') continue;

            let nums = [];
            try {
                const entries = Object.getOwnPropertyNames(obj).map(k => {
                    let v; try { v = obj[k]; } catch(e){} return v;
                });
                nums = entries.filter(v => typeof v === 'number' && isFinite(v));
            } catch(e) { continue; }

            // Pattern 1: 3 values all in [100, 50000] with similar magnitude (map dimensions)
            if (nums.length >= 3) {
                const first3 = nums.slice(0, 3);
                if (first3.every(v => v >= 100 && v <= 50000)) {
                    const max = Math.max(...first3);
                    const min = Math.min(...first3);
                    // Similar magnitude: max/min < 100
                    if (max / Math.max(min, 1) < 100) {
                        const score = min * max; // bigger map = more likely
                        if (score > bestScore) {
                            best = first3;
                            bestScore = score;
                        }
                    }
                }
            }

            // Pattern 2: exactly 6 values (AABB: minX,minY,minZ,maxX,maxY,maxZ)
            if (nums.length === 6) {
                const [a,b,c,d,e,f] = nums;
                // Check if first 3 < last 3 (min < max)
                if (d > a && e > b && f > c && Math.abs(d-a) > 100) {
                    const score = (d-a) * (e-b) * (f-c);
                    if (score > bestScore) {
                        best = [a, b, c, d, e, f]; // mark as AABB with 6 values
                        bestScore = score;
                    }
                }
            }

            if (budget > 0) {
                let keys = []; try { keys = Object.getOwnPropertyNames(obj); } catch(e) { continue; }
                for (const k of keys.slice(0, 50)) {
                    let v; try { v = obj[k]; } catch(e) { continue; }
                    if (v && typeof v === 'object' && !(v instanceof Function)) queue.push(v);
                }
            }
        }
        return best;
    };

    isSpace = () => {
        // 1) old name-based path
        try {
            const r = find(this._getWorld(), 'physicsScene.vector3.i:2');
            if (r && r[1] !== undefined) return r[1] === -300;
        } catch (e) {}

        // 2) scan for -300 marker
        try {
            const w = this._getWorld();
            if (!w) return false;
            const queue = [w];
            let budget = 3000;
            while (queue.length && budget > 0) {
                const obj = queue.shift();
                budget--;
                if (!obj || typeof obj !== 'object') continue;
                let nums = [];
                try {
                    nums = Object.getOwnPropertyNames(obj).map(k => {
                        let v; try { v = obj[k]; } catch(e){} return v;
                    }).filter(v => typeof v === 'number' && isFinite(v));
                } catch(e) { continue; }
                if (nums.length >= 1 && nums.length <= 4 && nums.includes(-300)) return true;
                if (budget > 0) {
                    let keys = []; try { keys = Object.getOwnPropertyNames(obj); } catch(e) { continue; }
                    for (const k of keys.slice(0, 40)) {
                        let v; try { v = obj[k]; } catch(e) { continue; }
                        if (v && typeof v === 'object') queue.push(v);
                    }
                }
            }
        } catch (e) {}
        return false;
    };

    getKillZone = () => {
        const killZone = { maxX: 0, maxY: 0, maxZ: 0, minX: 0, minY: 0, minZ: 0, boundZ: 0 };

        // 1) old name-based path
        let bounds = null;
        try {
            const r = find(this._getWorld(), 'physicsScene.collisionDetectorImpl.uniformGrid.aabb');
            if (r && r[1]) {
                const b = r[1];
                bounds = {
                    minX: 0, minY: 0, minZ: 0,
                    maxX: b[3] || 0, maxY: b[4] || 0, maxZ: b[5] || 0
                };
            }
        } catch (e) {}

        // 2) structural scan
        if (!bounds) {
            const dims = this._findMapDims();
            if (dims) {
                if (dims.length === 6) {
                    // AABB found
                    bounds = { minX: dims[0], minY: dims[1], minZ: dims[2], maxX: dims[3], maxY: dims[4], maxZ: dims[5] };
                } else {
                    // 3 dimensions (width, length, height), origin at (0,0,0)
                    bounds = { minX: 0, minY: 0, minZ: 0, maxX: dims[0], maxY: dims[1], maxZ: dims[2] };
                }
            }
        }

        if (!bounds) return;

        const isSpace = this.isSpace();
        killZone.maxX = bounds.maxX + 499;
        killZone.maxY = bounds.maxY + 499;
        killZone.maxZ = bounds.maxZ + (isSpace ? 3399 : 1999);
        killZone.minX = bounds.minX - 499;
        killZone.minY = bounds.minY - 499;
        killZone.minZ = bounds.minZ - 99;
        killZone.boundZ = bounds.maxZ;
        return killZone;
    };
}

export const battleMap = new BattleMap();
