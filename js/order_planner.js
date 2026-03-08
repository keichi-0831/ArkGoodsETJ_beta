/*
  智能凑单数学模型 v2

  建模：
  - 决策变量：每件商品 i 分配到某个订单 o（每件商品仅属于一个订单）
  - 目标函数：最大化 Σ_o [Bonus(total_o) - Shipping(total_o)] - λ * 订单数
  - 求解策略：多启发式初解 + 模拟退火局部搜索（移动/交换/拆分/合并）
*/

(function (root) {
    function generateSmartOrderPlanV2(items, inputs) {
        const EPS = 1e-6;
        const COMPLEXITY_PENALTY = 0.0005; // 平局打破，轻微偏好更少订单

        const bonus1Value = Number(inputs?.bonus1?.value) || 0;
        const bonus2Threshold = Number(inputs?.bonus2?.threshold) || 0;
        const bonus2Value = Number(inputs?.bonus2?.value) || 0;
        const bonus3Enabled = !!inputs?.bonus3?.enabled;
        const bonus3Threshold = Number(inputs?.bonus3?.threshold) || 0;
        const bonus3Value = Number(inputs?.bonus3?.value) || 0;
        const shippingThreshold = Number(inputs?.shipping?.threshold) || 0;
        const shippingFee = Number(inputs?.shipping?.fee) || 0;

        const normalizedItems = (Array.isArray(items) ? items : [])
            .map((item, idx) => ({
                id: item?.id ?? idx,
                name: item?.name || `商品${idx + 1}`,
                price: Number(item?.price) || 0
            }))
            .filter(item => item.price > EPS);

        if (normalizedItems.length === 0) {
            return {
                orders: [],
                totalBonusValue: 0,
                totalShippingFee: 0,
                bonusCounts: { 1: 0, 2: 0, 3: 0 },
                isolatedOrderInfo: null
            };
        }

        const totalValue = normalizedItems.reduce((sum, item) => sum + item.price, 0);

        const activeThresholds = [];
        if (shippingThreshold > EPS) activeThresholds.push(shippingThreshold);
        if (bonus2Threshold > EPS) activeThresholds.push(bonus2Threshold);
        if (bonus3Enabled && bonus3Threshold > EPS) activeThresholds.push(bonus3Threshold);
        const uniqueThresholds = [...new Set(activeThresholds)].sort((a, b) => a - b);

        const getBonusInfoForAmount = (amount) => {
            const bonus = { value: 0, tiers: [], highest_tier: 0 };

            if (amount > EPS && bonus1Value > 0) {
                bonus.value += bonus1Value;
                bonus.tiers.push(1);
                bonus.highest_tier = 1;
            }
            if (bonus2Threshold > EPS && amount + EPS >= bonus2Threshold) {
                bonus.value += bonus2Value;
                bonus.tiers.push(2);
                bonus.highest_tier = Math.max(bonus.highest_tier, 2);
            }
            if (bonus3Enabled && bonus3Threshold > EPS && amount + EPS >= bonus3Threshold) {
                bonus.value += bonus3Value;
                bonus.tiers.push(3);
                bonus.highest_tier = Math.max(bonus.highest_tier, 3);
            }

            bonus.tiers = [...new Set(bonus.tiers)].sort((a, b) => a - b);
            return bonus;
        };

        const getShipping = (amount) => {
            return (shippingThreshold > EPS && amount > EPS && amount + EPS < shippingThreshold) ? shippingFee : 0;
        };

        const normalizeOrders = (orders) => {
            return (Array.isArray(orders) ? orders : [])
                .map(order => {
                    const orderItems = (Array.isArray(order?.items) ? order.items : []).filter(Boolean);
                    const orderTotal = orderItems.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
                    return { items: orderItems, total: orderTotal };
                })
                .filter(order => order.items.length > 0 && order.total > EPS);
        };

        const cloneOrders = (orders) => {
            return orders.map(order => ({ items: [...order.items], total: order.total }));
        };

        const evaluateOrders = (orders) => {
            const validOrders = normalizeOrders(orders);
            let totalBonusValue = 0;
            let totalShippingFee = 0;

            for (const order of validOrders) {
                const bonus = getBonusInfoForAmount(order.total);
                totalBonusValue += bonus.value;
                totalShippingFee += getShipping(order.total);
            }

            const net = totalBonusValue - totalShippingFee;
            const objective = net - COMPLEXITY_PENALTY * validOrders.length;

            return {
                orders: validOrders,
                totalBonusValue,
                totalShippingFee,
                net,
                objective,
                orderCount: validOrders.length
            };
        };

        const isBetterMetric = (candidate, incumbent) => {
            if (!incumbent) return true;
            if (candidate.objective > incumbent.objective + 1e-9) return true;
            if (Math.abs(candidate.objective - incumbent.objective) <= 1e-9) {
                if (candidate.net > incumbent.net + 1e-9) return true;
                if (Math.abs(candidate.net - incumbent.net) <= 1e-9) {
                    if (candidate.totalShippingFee < incumbent.totalShippingFee - 1e-9) return true;
                    if (Math.abs(candidate.totalShippingFee - incumbent.totalShippingFee) <= 1e-9) {
                        if (candidate.orderCount < incumbent.orderCount) return true;
                    }
                }
            }
            return false;
        };

        // 确定性随机：同输入同结果，便于复现
        const seedStr = normalizedItems
            .map(it => `${it.name}:${it.price.toFixed(4)}`)
            .sort()
            .join('|')
            + `|b1=${bonus1Value}|b2t=${bonus2Threshold}|b2v=${bonus2Value}|b3e=${bonus3Enabled ? 1 : 0}|b3t=${bonus3Threshold}|b3v=${bonus3Value}|st=${shippingThreshold}|sf=${shippingFee}`;

        let seed = 2166136261;
        for (let i = 0; i < seedStr.length; i++) {
            seed ^= seedStr.charCodeAt(i);
            seed = Math.imul(seed, 16777619);
        }
        seed >>>= 0;

        const random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const randInt = (maxExclusive) => {
            if (maxExclusive <= 1) return 0;
            return Math.floor(random() * maxExclusive);
        };

        const buildBalancedSeed = (k) => {
            const orderCount = Math.max(1, Math.min(k, normalizedItems.length));
            const orders = Array.from({ length: orderCount }, () => ({ items: [], total: 0 }));
            const sorted = [...normalizedItems].sort((a, b) => b.price - a.price);

            for (const item of sorted) {
                let target = 0;
                for (let i = 1; i < orders.length; i++) {
                    if (orders[i].total < orders[target].total) target = i;
                }
                orders[target].items.push(item);
                orders[target].total += item.price;
            }

            return normalizeOrders(orders);
        };

        const buildThresholdSeed = (target) => {
            if (!(target > EPS)) return null;

            const sorted = [...normalizedItems].sort((a, b) => b.price - a.price);
            const orders = [];

            for (const item of sorted) {
                let bestIdx = -1;
                let bestScore = Infinity;

                for (let i = 0; i < orders.length; i++) {
                    const order = orders[i];
                    const newTotal = order.total + item.price;
                    const score = Math.abs(target - newTotal) + Math.max(0, newTotal - target) * 4;

                    if (score < bestScore) {
                        bestScore = score;
                        bestIdx = i;
                    }
                }

                if (bestIdx === -1 || bestScore > item.price * 4) {
                    orders.push({ items: [item], total: item.price });
                } else {
                    orders[bestIdx].items.push(item);
                    orders[bestIdx].total += item.price;
                }
            }

            return normalizeOrders(orders);
        };

        const proposeRelocate = (orders) => {
            const sourceCandidates = [];
            for (let i = 0; i < orders.length; i++) {
                if (orders[i].items.length > 0) sourceCandidates.push(i);
            }
            if (sourceCandidates.length === 0) return null;

            const sourceIdx = sourceCandidates[randInt(sourceCandidates.length)];
            const sourceOrder = orders[sourceIdx];
            const itemIdx = randInt(sourceOrder.items.length);

            const candidate = cloneOrders(orders);
            const movedItem = candidate[sourceIdx].items.splice(itemIdx, 1)[0];
            candidate[sourceIdx].total -= movedItem.price;

            const destinationPoolSize = candidate.length + 1; // 最后一位表示新建订单
            let destinationIdx = randInt(destinationPoolSize);
            if (destinationIdx === sourceIdx && destinationPoolSize > 1) {
                destinationIdx = (destinationIdx + 1) % destinationPoolSize;
            }

            if (destinationIdx === candidate.length) {
                candidate.push({ items: [movedItem], total: movedItem.price });
            } else {
                candidate[destinationIdx].items.push(movedItem);
                candidate[destinationIdx].total += movedItem.price;
            }

            return normalizeOrders(candidate);
        };

        const proposeSwap = (orders) => {
            const indexes = [];
            for (let i = 0; i < orders.length; i++) {
                if (orders[i].items.length > 0) indexes.push(i);
            }
            if (indexes.length < 2) return null;

            const aIdx = indexes[randInt(indexes.length)];
            let bIdx = indexes[randInt(indexes.length)];
            if (aIdx === bIdx) {
                bIdx = indexes[(indexes.indexOf(aIdx) + 1) % indexes.length];
            }
            if (aIdx === bIdx) return null;

            const candidate = cloneOrders(orders);
            const a = candidate[aIdx];
            const b = candidate[bIdx];
            if (a.items.length === 0 || b.items.length === 0) return null;

            const ai = randInt(a.items.length);
            const bi = randInt(b.items.length);
            const itemA = a.items[ai];
            const itemB = b.items[bi];

            a.items[ai] = itemB;
            b.items[bi] = itemA;
            a.total = a.total - itemA.price + itemB.price;
            b.total = b.total - itemB.price + itemA.price;

            return normalizeOrders(candidate);
        };

        const proposeMerge = (orders) => {
            if (orders.length < 2) return null;

            const a = randInt(orders.length);
            let b = randInt(orders.length);
            if (a === b) b = (b + 1) % orders.length;
            if (a === b) return null;

            const candidate = cloneOrders(orders);
            const first = Math.min(a, b);
            const second = Math.max(a, b);

            candidate[first].items.push(...candidate[second].items);
            candidate[first].total += candidate[second].total;
            candidate.splice(second, 1);

            return normalizeOrders(candidate);
        };

        const proposeSplit = (orders) => {
            const splitCandidates = [];
            for (let i = 0; i < orders.length; i++) {
                if (orders[i].items.length >= 2 && orders[i].total > EPS) splitCandidates.push(i);
            }
            if (splitCandidates.length === 0) return null;

            const idx = splitCandidates[randInt(splitCandidates.length)];
            const base = orders[idx];

            let target = base.total / 2;
            const feasibleThresholds = uniqueThresholds.filter(t => base.total > t + EPS);
            if (feasibleThresholds.length > 0) {
                target = feasibleThresholds[randInt(feasibleThresholds.length)];
            }

            const sorted = [...base.items].sort((x, y) => y.price - x.price);
            const A = { items: [], total: 0 };
            const B = { items: [], total: 0 };

            for (const item of sorted) {
                const chooseA = Math.abs(target - (A.total + item.price)) <= Math.abs(target - (B.total + item.price));
                if (chooseA) {
                    A.items.push(item);
                    A.total += item.price;
                } else {
                    B.items.push(item);
                    B.total += item.price;
                }
            }

            if (A.items.length === 0 || B.items.length === 0) {
                A.items = [];
                B.items = [];
                A.total = 0;
                B.total = 0;
                sorted.forEach((item, i) => {
                    if (i % 2 === 0) {
                        A.items.push(item);
                        A.total += item.price;
                    } else {
                        B.items.push(item);
                        B.total += item.price;
                    }
                });
            }

            if (A.items.length === 0 || B.items.length === 0) return null;

            const candidate = cloneOrders(orders);
            candidate.splice(idx, 1, A, B);
            return normalizeOrders(candidate);
        };

        const proposeNeighbor = (orders) => {
            const p = random();
            if (p < 0.52) return proposeRelocate(orders);
            if (p < 0.78) return proposeSwap(orders);
            if (p < 0.90) return proposeSplit(orders);
            return proposeMerge(orders);
        };

        const n = normalizedItems.length;
        const iterationBudget = n > 200 ? 1500 : (n > 100 ? 2200 : 3200);
        const restartBudget = n > 200 ? 4 : (n > 100 ? 5 : 7);

        const optimizeFromSeed = (seedOrders) => {
            let currentOrders = normalizeOrders(cloneOrders(seedOrders));
            let currentMetric = evaluateOrders(currentOrders);
            let bestLocal = { orders: cloneOrders(currentOrders), metric: currentMetric };

            let temperature = Math.max(0.03, totalValue / Math.max(180, n * 12));

            for (let iter = 0; iter < iterationBudget; iter++) {
                const candidateOrders = proposeNeighbor(currentOrders);
                if (!candidateOrders || candidateOrders.length === 0) continue;

                const candidateMetric = evaluateOrders(candidateOrders);
                const delta = candidateMetric.objective - currentMetric.objective;

                let accept = false;
                if (delta > 1e-9) {
                    accept = true;
                } else {
                    const exponent = Math.max(-50, delta / Math.max(temperature, 1e-9));
                    accept = random() < Math.exp(exponent);
                }

                if (accept) {
                    currentOrders = candidateOrders;
                    currentMetric = candidateMetric;
                    if (isBetterMetric(candidateMetric, bestLocal.metric)) {
                        bestLocal = { orders: cloneOrders(candidateOrders), metric: candidateMetric };
                    }
                }

                temperature *= 0.9992;
            }

            return bestLocal;
        };

        const seeds = [];
        seeds.push([{ items: [...normalizedItems], total: totalValue }]);

        const kSet = new Set([1, 2, 3, 4, 5]);
        const referenceThreshold = Math.max(shippingThreshold, bonus2Threshold, (bonus3Enabled ? bonus3Threshold : 0), 1);
        const roughK = Math.round(totalValue / referenceThreshold);
        [roughK - 2, roughK - 1, roughK, roughK + 1, roughK + 2].forEach(k => kSet.add(k));

        const maxSeedK = Math.min(n, 12);
        [...kSet]
            .filter(k => k >= 1 && k <= maxSeedK)
            .sort((a, b) => a - b)
            .forEach(k => seeds.push(buildBalancedSeed(k)));

        uniqueThresholds.forEach(t => {
            const thresholdSeed = buildThresholdSeed(t);
            if (thresholdSeed && thresholdSeed.length > 0) {
                seeds.push(thresholdSeed);
            }
        });

        const dedupedSeeds = [];
        const seen = new Set();
        for (const seedOrders of seeds) {
            const normalized = normalizeOrders(seedOrders);
            if (normalized.length === 0) continue;

            const signature = normalized
                .map(o => o.total.toFixed(2))
                .sort((a, b) => Number(a) - Number(b))
                .join('|');

            if (!seen.has(signature)) {
                seen.add(signature);
                dedupedSeeds.push(normalized);
            }
        }

        let globalBest = null;
        for (const seedOrders of dedupedSeeds.slice(0, restartBudget)) {
            const localBest = optimizeFromSeed(seedOrders);
            if (!globalBest || isBetterMetric(localBest.metric, globalBest.metric)) {
                globalBest = localBest;
            }
        }

        if (!globalBest) {
            const fallback = [{ items: [...normalizedItems], total: totalValue }];
            globalBest = { orders: fallback, metric: evaluateOrders(fallback) };
        }

        const finalOrders = normalizeOrders(globalBest.orders)
            .map(order => ({ items: [...order.items], total: order.total }))
            .sort((a, b) => b.total - a.total);

        let totalBonusValue = 0;
        let totalShippingFee = 0;
        const bonusCounts = { 1: 0, 2: 0, 3: 0 };

        finalOrders.forEach(order => {
            const bonus = getBonusInfoForAmount(order.total);
            const shipping = getShipping(order.total);
            order.bonus = bonus;
            order.shipping = shipping;
            totalBonusValue += bonus.value;
            totalShippingFee += shipping;
            bonus.tiers.forEach(tier => {
                if (bonusCounts[tier] !== undefined) bonusCounts[tier]++;
            });
        });

        return {
            orders: finalOrders,
            totalBonusValue,
            totalShippingFee,
            bonusCounts,
            isolatedOrderInfo: null
        };
    }

    root.generateSmartOrderPlanV2 = generateSmartOrderPlanV2;
})(typeof window !== 'undefined' ? window : globalThis);
