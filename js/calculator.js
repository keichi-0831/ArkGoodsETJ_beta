/* 计算器编排层（协调输入、定价、凑单、展示） */

function updateItemConfigAndRecalculate(typeKeyChanged) {
    const itemConfig = itemTypes[typeKeyChanged];
    if (!itemConfig) return;

    const idPrefix = itemConfig.id_prefix;
    const nameInput = document.getElementById(`item-name-${idPrefix}`);
    const priceInput = document.getElementById(`item-price-${idPrefix}`);
    const charsInput = document.getElementById(`item-chars-${idPrefix}`);
    const setsInput = document.getElementById(`item-sets-${idPrefix}`);

    if (!itemConfig.defaults) itemConfig.defaults = {};

    if (nameInput) {
        const newName = nameInput.value || itemConfig.defaults.name || itemConfig.key;
        itemConfig.key = newName;
        itemConfig.defaults.name = newName;
    }
    if (priceInput) itemConfig.defaults.price = priceInput.value;
    if (charsInput) itemConfig.defaults.chars = charsInput.value;
    if (setsInput) itemConfig.defaults.sets = setsInput.value;

    calculateAll();
    calculateSummary();
}

function updateCalculatorDisplay() {
    const dynamicOpeningDisplay = document.getElementById('dynamic-items-opening-display');
    const dynamicFinalDiscountDisplay = document.getElementById('dynamic-items-final-discount-display');

    if (dynamicOpeningDisplay) dynamicOpeningDisplay.innerHTML = '';
    if (dynamicFinalDiscountDisplay) dynamicFinalDiscountDisplay.innerHTML = '';

    Object.keys(itemTypes).forEach(typeKey => {
        const itemConfig = itemTypes[typeKey];
        if (!itemConfig || itemConfig.isDynamicTabContent) return;

        const idPrefix = itemConfig.id_prefix;
        const currentName = itemConfig.key;

        const price = (itemConfig.defaults && itemConfig.defaults.price !== undefined)
            ? itemConfig.defaults.price
            : '';
        const sets = (itemConfig.defaults && itemConfig.defaults.sets !== undefined)
            ? itemConfig.defaults.sets
            : '';

        if (itemConfig.isDynamic && dynamicOpeningDisplay) {
            const hr = document.createElement('hr');
            hr.dataset.prefix = idPrefix;
            dynamicOpeningDisplay.appendChild(hr);

            const priceGroup = document.createElement('div');
            priceGroup.className = 'input-group';
            const priceLabel = document.createElement('label');
            priceLabel.id = `${idPrefix}-price-label`;
            priceLabel.textContent = `${currentName} - 价格`;
            const priceDisplay = document.createElement('span');
            priceDisplay.id = `${idPrefix}-price-display`;
            priceDisplay.className = 'display-field';
            priceDisplay.textContent = price;
            priceGroup.appendChild(priceLabel);
            priceGroup.appendChild(priceDisplay);
            dynamicOpeningDisplay.appendChild(priceGroup);

            const setsGroup = document.createElement('div');
            setsGroup.className = 'input-group';
            const setsLabel = document.createElement('label');
            setsLabel.id = `${idPrefix}-sets-label`;
            setsLabel.textContent = `${currentName} - ${itemConfig.setsLabel || (itemConfig.hasSets ? '配数' : '')}`;
            const setsDisplay = document.createElement('span');
            setsDisplay.id = `${idPrefix}-sets-display`;
            setsDisplay.className = 'display-field';
            setsDisplay.textContent = sets;
            setsGroup.appendChild(setsLabel);
            setsGroup.appendChild(setsDisplay);
            dynamicOpeningDisplay.appendChild(setsGroup);
        } else {
            const priceLabel = document.getElementById(`${idPrefix}-price-label`);
            const priceDisplay = document.getElementById(`${idPrefix}-price-display`);
            const setsLabel = document.getElementById(`${idPrefix}-sets-label`);
            const setsDisplay = document.getElementById(`${idPrefix}-sets-display`);

            if (priceLabel) priceLabel.textContent = `${currentName} - 价格`;
            if (priceDisplay) priceDisplay.textContent = price;
            if (setsLabel) setsLabel.textContent = `${currentName} - ${itemConfig.setsLabel || (itemConfig.hasSets ? '配数' : '')}`;
            if (setsDisplay) setsDisplay.textContent = sets;
        }

        if (itemConfig.isDynamic && dynamicFinalDiscountDisplay) {
            const p = document.createElement('p');
            const finalPriceNameDisplay = document.createElement('span');
            finalPriceNameDisplay.id = `final-${idPrefix}-name-display`;
            finalPriceNameDisplay.textContent = currentName;
            const finalPriceField = document.createElement('span');
            finalPriceField.id = itemConfig.avgPriceId;
            finalPriceField.className = 'result-field';
            finalPriceField.textContent = '0.00';

            p.appendChild(finalPriceNameDisplay);
            p.append('均价: ');
            p.appendChild(finalPriceField);
            p.append(' 元');
            dynamicFinalDiscountDisplay.appendChild(p);
        } else {
            const finalPriceNameDisplay = document.getElementById(`final-${idPrefix}-name-display`);
            if (finalPriceNameDisplay) finalPriceNameDisplay.textContent = currentName;
            if (itemConfig.isSticker) {
                const finalStickerPairNameDisplay = document.getElementById('final-sticker-pair-name-display');
                if (finalStickerPairNameDisplay) finalStickerPairNameDisplay.textContent = currentName;
            }
        }

        const tabButton = document.querySelector(`.item-tab-button[data-tab="${typeKey}"]`);
        if (tabButton) tabButton.textContent = `【${currentName}】`;

        const tableH3 = document.querySelector(`#table-${typeKey} h3`);
        if (tableH3) tableH3.textContent = `${currentName} 排表`;
    });
}

function handleCharacterCountChangeAndCalc(typeKeyChanged) {
    const itemConfig = itemTypes[typeKeyChanged];
    if (!itemConfig || itemConfig.isDynamicTabContent || !itemConfig.hasChars) return;

    const idPrefix = itemConfig.id_prefix;
    const tableBody = document.querySelector(`#data-table-${typeKeyChanged} tbody`);
    const charCountInput = document.getElementById(`item-chars-${idPrefix}`);
    const newCharCount = parseInt(charCountInput?.value, 10) || 0;

    if (itemConfig.defaults) itemConfig.defaults.chars = String(newCharCount);
    if (!tableBody) {
        calculateAll();
        calculateSummary();
        return;
    }

    const currentRows = Array.from(tableBody.rows);
    const currentRowCount = currentRows.length;

    if (newCharCount > currentRowCount) {
        for (let i = currentRowCount; i < newCharCount; i++) {
            const newRow = tableBody.insertRow();
            populateTableRow(newRow, typeKeyChanged, i, {});
        }
    } else if (newCharCount < currentRowCount) {
        let proceedWithRemoval = true;
        for (let i = currentRowCount - 1; i >= newCharCount; i--) {
            let hasData = false;

            currentRows[i].querySelectorAll('.dist-entry').forEach(entry => {
                if (
                    entry.querySelector('.dist-name').value.trim() ||
                    (parseInt(entry.querySelector('.dist-quantity').value, 10) || 0) > 0
                ) {
                    hasData = true;
                }
            });

            const charNameInput = currentRows[i].querySelector('input[placeholder="角色名..."]');
            if (charNameInput && charNameInput.value.trim()) hasData = true;

            const adjPriceInput = currentRows[i].querySelector('.adj-price');
            if (adjPriceInput && (parseFloat(adjPriceInput.value) || 0) !== 0) hasData = true;

            if (hasData) {
                const targetName = charNameInput?.value || `行 ${i + 1}`;
                if (!confirm(`角色“${targetName}”的排表或调价数据将被删除，确定更改角色数吗？`)) {
                    if (charCountInput) charCountInput.value = String(currentRowCount);
                    if (itemConfig.defaults) itemConfig.defaults.chars = String(currentRowCount);
                    proceedWithRemoval = false;
                    break;
                }
            }
        }

        if (proceedWithRemoval) {
            for (let i = currentRowCount - 1; i >= newCharCount; i--) {
                tableBody.deleteRow(i);
            }
        }
    }

    calculateAll();
    calculateSummary();
}

function buildEmptyOrderPlan() {
    return {
        orders: [],
        totalBonusValue: 0,
        totalShippingFee: 0,
        bonusCounts: { 1: 0, 2: 0, 3: 0 },
        isolatedOrderInfo: null
    };
}

function getOrderBonusInfoByAmount(amount, inputs) {
    const EPS = 1e-6;
    const b1Value = Number(inputs?.bonus1?.value) || 0;
    const b2Threshold = Number(inputs?.bonus2?.threshold) || 0;
    const b2Value = Number(inputs?.bonus2?.value) || 0;
    const b3Enabled = !!inputs?.bonus3?.enabled;
    const b3Threshold = Number(inputs?.bonus3?.threshold) || 0;
    const b3Value = Number(inputs?.bonus3?.value) || 0;

    const bonus = { value: 0, tiers: [], highest_tier: 0 };

    if (amount > EPS && b1Value > 0) {
        bonus.value += b1Value;
        bonus.tiers.push(1);
        bonus.highest_tier = 1;
    }
    if (b2Threshold > EPS && amount + EPS >= b2Threshold) {
        bonus.value += b2Value;
        bonus.tiers.push(2);
        bonus.highest_tier = Math.max(bonus.highest_tier, 2);
    }
    if (b3Enabled && b3Threshold > EPS && amount + EPS >= b3Threshold) {
        bonus.value += b3Value;
        bonus.tiers.push(3);
        bonus.highest_tier = Math.max(bonus.highest_tier, 3);
    }

    bonus.tiers = [...new Set(bonus.tiers)].sort((a, b) => a - b);
    return bonus;
}

function getOrderShippingFeeByAmount(amount, inputs) {
    const EPS = 1e-6;
    const threshold = Number(inputs?.shipping?.threshold) || 0;
    const fee = Number(inputs?.shipping?.fee) || 0;
    return threshold > EPS && amount > EPS && amount + EPS < threshold ? fee : 0;
}

function normalizeOrderPlan(plan, items, inputs) {
    const normalizedItems = Array.isArray(items) ? items.filter(Boolean) : [];
    const incomingOrders = Array.isArray(plan?.orders) ? plan.orders : [];

    let normalizedOrders = incomingOrders
        .map(order => {
            const orderItems = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
            const rawTotal = Number(order?.total);
            const total = Number.isFinite(rawTotal)
                ? rawTotal
                : orderItems.reduce((sum, item) => sum + (Number(item?.price) || 0), 0);

            if (orderItems.length === 0 || total <= 0) return null;

            const bonus = (order?.bonus && typeof order.bonus === 'object')
                ? order.bonus
                : getOrderBonusInfoByAmount(total, inputs);
            const shipping = Number.isFinite(Number(order?.shipping))
                ? Number(order.shipping)
                : getOrderShippingFeeByAmount(total, inputs);

            return {
                items: orderItems,
                total,
                bonus,
                shipping
            };
        })
        .filter(Boolean);

    if (normalizedOrders.length === 0 && normalizedItems.length > 0) {
        const total = normalizedItems.reduce((sum, item) => sum + (Number(item?.price) || 0), 0);
        normalizedOrders = [{
            items: [...normalizedItems],
            total,
            bonus: getOrderBonusInfoByAmount(total, inputs),
            shipping: getOrderShippingFeeByAmount(total, inputs)
        }];
    }

    let totalBonusValue = 0;
    let totalShippingFee = 0;
    const bonusCounts = { 1: 0, 2: 0, 3: 0 };

    normalizedOrders.forEach(order => {
        const bonus = getOrderBonusInfoByAmount(order.total, inputs);
        order.bonus = bonus;
        order.shipping = getOrderShippingFeeByAmount(order.total, inputs);

        totalBonusValue += bonus.value;
        totalShippingFee += order.shipping;
        bonus.tiers.forEach(tier => {
            if (bonusCounts[tier] !== undefined) bonusCounts[tier]++;
        });
    });

    return {
        orders: normalizedOrders,
        totalBonusValue,
        totalShippingFee,
        bonusCounts,
        isolatedOrderInfo: plan?.isolatedOrderInfo || null
    };
}

function calculateOrderPlan(items, inputs) {
    const normalizedItems = Array.isArray(items)
        ? items.filter(item => (Number(item?.price) || 0) > 0)
        : [];

    if (normalizedItems.length === 0) {
        return buildEmptyOrderPlan();
    }

    if (typeof generateSmartOrderPlanV2 === 'function') {
        try {
            const rawPlan = generateSmartOrderPlanV2(normalizedItems, inputs);
            return normalizeOrderPlan(rawPlan, normalizedItems, inputs);
        } catch (error) {
            console.error('智能凑单 V2 执行失败，已回退到基础方案：', error);
        }
    }

    return normalizeOrderPlan({
        orders: [{
            items: [...normalizedItems],
            total: normalizedItems.reduce((sum, item) => sum + (Number(item?.price) || 0), 0)
        }]
    }, normalizedItems, inputs);
}

function calculateAll() {
    updateCalculatorDisplay();
    const inputs = getInputs();

    const singleItemTotal = calculateSingleItemTotal();
    const { mainItemsTotal, passTotalVal } = calculateMainTotals(inputs);

    const totalExcludingPass = mainItemsTotal - passTotalVal + singleItemTotal;
    const totalBeforeDiscount = mainItemsTotal + singleItemTotal;

    const singleItemTotalEl = document.getElementById('single-item-total');
    const totalExcludingPassEl = document.getElementById('total-excluding-pass');
    const totalBeforeDiscountEl = document.getElementById('total-before-discount');

    if (singleItemTotalEl) singleItemTotalEl.textContent = singleItemTotal.toFixed(2);
    if (totalExcludingPassEl) totalExcludingPassEl.textContent = totalExcludingPass.toFixed(2);
    if (totalBeforeDiscountEl) totalBeforeDiscountEl.textContent = totalBeforeDiscount.toFixed(2);

    const allItems = collectAllItemsForOrderPlan(inputs);
    lastOrderPlan = calculateOrderPlan(allItems, inputs);
    displayOrderPlan(lastOrderPlan, inputs);

    const totalBonusValueForDiscount = calculateTotalBonusValueForDiscount(inputs, lastOrderPlan);
    const bonusTotalValueEl = document.getElementById('bonus-total-value');
    if (bonusTotalValueEl) bonusTotalValueEl.textContent = totalBonusValueForDiscount.toFixed(2);

    const discountedPrice = calculateDiscountedPrice(totalBeforeDiscount, inputs);
    const totalAfterDiscountResult = discountedPrice + (lastOrderPlan?.totalShippingFee || 0) - totalBonusValueForDiscount;

    const totalAfterDiscountEl = document.getElementById('total-after-discount');
    if (totalAfterDiscountEl) totalAfterDiscountEl.textContent = totalAfterDiscountResult.toFixed(2);

    const finalDiscountRateEl = document.getElementById('final-discount-rate');
    const hasBaseAmount = totalBeforeDiscount > 0;
    const calculatedFinalDiscountRate = hasBaseAmount
        ? (totalAfterDiscountResult / totalBeforeDiscount)
        : 1;

    if (finalDiscountRateEl) {
        finalDiscountRateEl.textContent = hasBaseAmount
            ? calculatedFinalDiscountRate.toFixed(4)
            : 'N/A';
    }

    const effectiveFinalDiscountRate = getEffectiveFinalDiscountRate(calculatedFinalDiscountRate);
    updateFinalPrices(effectiveFinalDiscountRate, inputs);
    updateBonusGapInfo(totalBeforeDiscount, inputs, lastOrderPlan);
    updateAllTablePrices();
}

function displayOrderPlan(plan, inputs) {
    const outputDiv = document.getElementById('order-plan-output');
    const bonus1CountEl = document.getElementById('bonus1-count');
    const bonus2CountEl = document.getElementById('bonus2-count');
    const bonus3CountEl = document.getElementById('bonus3-count');

    const safePlan = plan || buildEmptyOrderPlan();
    const safeOrders = Array.isArray(safePlan.orders) ? safePlan.orders : [];

    if (!outputDiv) return;

    if (safeOrders.length === 0) {
        outputDiv.textContent = '无商品，无法生成方案。';
        if (bonus1CountEl) bonus1CountEl.textContent = '0';
        if (bonus2CountEl) bonus2CountEl.textContent = '0';
        if (bonus3CountEl) bonus3CountEl.textContent = '0';
        return;
    }

    const sortedOrders = [...safeOrders].sort((a, b) => b.total - a.total);
    let text = `最佳方案建议分 ${sortedOrders.length} 单（总净收益参考: ${(safePlan.totalBonusValue - safePlan.totalShippingFee).toFixed(2)}元）\n\n`;

    sortedOrders.forEach((order, index) => {
        text += `--- 订单 ${index + 1} ---\n`;
        text += `金额: ${order.total.toFixed(2)} 元\n`;

        const itemSummary = {};
        order.items.forEach(item => {
            const itemName = item?.name || '未命名商品';
            itemSummary[itemName] = (itemSummary[itemName] || 0) + 1;
        });
        const itemStrings = Object.entries(itemSummary).map(([name, count]) => `${name} x${count}`);
        text += `商品: ${itemStrings.join(', ')}\n`;

        const bonus = order.bonus || getOrderBonusInfoByAmount(order.total, inputs);
        const shipping = Number.isFinite(Number(order.shipping))
            ? Number(order.shipping)
            : getOrderShippingFeeByAmount(order.total, inputs);

        const bonusText = bonus.tiers.length > 0
            ? `获得 ${bonus.tiers.join('、')} 档特典 (价值 ${bonus.value.toFixed(2)} 元)`
            : '无特典';
        text += `特典: ${bonusText}\n`;
        text += `邮费: ${shipping > 0 ? `需要邮费 ${shipping.toFixed(2)} 元` : '包邮'}\n\n`;
    });

    text += `--- 方案总结 ---\n`;
    text += `总邮费: ${safePlan.totalShippingFee.toFixed(2)} 元\n`;
    text += `特典详情 (参考): 一档x${safePlan.bonusCounts[1]}, 二档x${safePlan.bonusCounts[2]}, 三档x${safePlan.bonusCounts[3]}\n`;
    text += `特典总价值 (参考): ${safePlan.totalBonusValue.toFixed(2)} 元\n`;

    if (safePlan.isolatedOrderInfo && Number(safePlan.isolatedOrderInfo.totalAmount) > 0) {
        text += `\n注意: 方案中存在 ${Number(safePlan.isolatedOrderInfo.totalAmount).toFixed(2)} 元的零碎谷`;
        text += ` (含 ${Number(safePlan.isolatedOrderInfo.itemCount) || 0} 件商品)，`;
        text += '因无法独立产生正净收益，已尝试合并。';
    }

    outputDiv.textContent = text;
    if (bonus1CountEl) bonus1CountEl.textContent = String(safePlan.bonusCounts[1] || 0);
    if (bonus2CountEl) bonus2CountEl.textContent = String(safePlan.bonusCounts[2] || 0);
    if (bonus3CountEl) bonus3CountEl.textContent = String(safePlan.bonusCounts[3] || 0);
}

function updateBonusGapInfo(preDiscountTotalFromUI, inputs, plan) {
    void preDiscountTotalFromUI;

    const infoDiv = document.getElementById('bonus-gap-info');
    if (!infoDiv) return;

    if (!plan || !Array.isArray(plan.orders)) {
        infoDiv.textContent = '无法生成方案或无商品可规划。';
        return;
    }

    const messages = [];

    if (plan.isolatedOrderInfo && Number(plan.isolatedOrderInfo.totalAmount) > 0) {
        const totalAmount = Number(plan.isolatedOrderInfo.totalAmount) || 0;
        const itemCount = Number(plan.isolatedOrderInfo.itemCount) || 0;

        messages.push(`当前凑单方案存在 ${totalAmount.toFixed(2)} 元的零碎谷 (含${itemCount}件商品)，已尝试合并到其他订单。`);

        const thresholds = [];
        if ((Number(inputs?.shipping?.threshold) || 0) > 0) {
            thresholds.push({
                name: `包邮 (${Number(inputs.shipping.threshold).toFixed(2)}元)`,
                threshold: Number(inputs.shipping.threshold)
            });
        }
        if ((Number(inputs?.bonus2?.threshold) || 0) > 0) {
            thresholds.push({
                name: `二档 (${Number(inputs.bonus2.threshold).toFixed(2)}元)`,
                threshold: Number(inputs.bonus2.threshold)
            });
        }
        if (inputs?.bonus3?.enabled && (Number(inputs?.bonus3?.threshold) || 0) > 0) {
            thresholds.push({
                name: `三档 (${Number(inputs.bonus3.threshold).toFixed(2)}元)`,
                threshold: Number(inputs.bonus3.threshold)
            });
        }

        thresholds.sort((a, b) => a.threshold - b.threshold);
        const next = thresholds.find(t => t.threshold > totalAmount + 1e-6);
        if (next) {
            messages.push(` -> 这部分零碎谷距离独立成单并达到“${next.name}”还差 ${(next.threshold - totalAmount).toFixed(2)} 元。`);
        }
    }

    plan.orders.forEach((order, index) => {
        const currentBonus = getOrderBonusInfoByAmount(order.total, inputs);
        const candidates = [];

        const shippingThreshold = Number(inputs?.shipping?.threshold) || 0;
        const bonus2Threshold = Number(inputs?.bonus2?.threshold) || 0;
        const bonus3Threshold = Number(inputs?.bonus3?.threshold) || 0;

        if (shippingThreshold > 0 && order.total + 1e-6 < shippingThreshold) {
            candidates.push({ name: '包邮', threshold: shippingThreshold });
        }
        if (bonus2Threshold > 0 && !currentBonus.tiers.includes(2) && order.total + 1e-6 < bonus2Threshold) {
            candidates.push({ name: '二档', threshold: bonus2Threshold });
        }
        if (inputs?.bonus3?.enabled && bonus3Threshold > 0 && !currentBonus.tiers.includes(3) && order.total + 1e-6 < bonus3Threshold) {
            candidates.push({ name: '三档', threshold: bonus3Threshold });
        }

        candidates.sort((a, b) => a.threshold - b.threshold);
        const next = candidates[0];
        if (next) {
            const gap = next.threshold - order.total;
            if (gap > 1e-6) {
                messages.push(`订单 ${index + 1} (${order.total.toFixed(2)}元) 距离更高档(${next.name}, ${next.threshold.toFixed(2)}元)还差 ${gap.toFixed(2)}元。`);
            }
        }
    });

    if (messages.length === 0) {
        messages.push(plan.orders.length > 0
            ? '所有订单均已满足所有可用特典门槛或无更高门槛/包邮。'
            : '无商品或订单，无法提供凑单建议。');
    }

    infoDiv.textContent = messages.join('\n');
}
