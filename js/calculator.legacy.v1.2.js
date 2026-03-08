/* 计算器核心逻辑 */

        function getInputs() {
            const getNum = id => parseFloat(document.getElementById(id).value) || 0;
            const getVal = id => document.getElementById(id).value;
            const getDiscount = id => parseFloat(document.getElementById(id).value) || 1;
            let extraDiscounts = Array.from(document.querySelectorAll('.extra-discount-input')).map(input => parseFloat(input.value) || 1);
            let extraCoupons = Array.from(document.querySelectorAll('.extra-coupon-input')).map(input => parseFloat(input.value) || 0);

            const inputs = {
                bonus1: { value: getNum('bonus1-value'), manual_count: getVal('bonus1-count-manual') },
                bonus2: { threshold: getNum('bonus2-threshold'), value: getNum('bonus2-value'), manual_count: getVal('bonus2-count-manual') },
                bonus3: { enabled: document.getElementById('enable-bonus3').checked, threshold: getNum('bonus3-threshold'), value: getNum('bonus3-value'), manual_count: getVal('bonus3-count-manual') },
                manjian: { threshold: getNum('manjian-threshold'), value: getNum('manjian-value') },
                vipDiscount: getDiscount('vip-discount'),
                goldDiscount: getDiscount('gold-discount'),
                extraDiscounts: extraDiscounts,
                coupons: { c300_20: getNum('coupon-300-20'), c200_10: getNum('coupon-200-10'), extra: extraCoupons.reduce((a, b) => a + b, 0) },
                shipping: { threshold: getNum('free-shipping-threshold'), fee: getNum('shipping-fee') }
            };

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                if (!itemConfig.isDynamicTabContent) {
                    const currentDefaults = itemConfig.defaults || {};
                    inputs[typeKey] = {
                        name: currentDefaults.name || itemConfig.key,
                        price: parseFloat(currentDefaults.price) || 0,
                        chars: parseInt(currentDefaults.chars) || 0,
                        sets: parseInt(currentDefaults.sets) || 0,
                    };
                }
            });
            return inputs;
        }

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
                const newName = nameInput.value || (itemConfig.defaults.name || itemConfig.key);
                itemConfig.key = newName;
                itemConfig.defaults.name = newName;
            }
            if (priceInput) {
                itemConfig.defaults.price = priceInput.value;
            }
            if (charsInput) {
                itemConfig.defaults.chars = charsInput.value;
            }
            if (setsInput) {
                itemConfig.defaults.sets = setsInput.value;
            }

            updateCalculatorDisplay();
        }

        function updateCalculatorDisplay() {
            const dynamicOpeningDisplay = document.getElementById('dynamic-items-opening-display');
            const dynamicFinalDiscountDisplay = document.getElementById('dynamic-items-final-discount-display');
            dynamicOpeningDisplay.innerHTML = '';
            dynamicFinalDiscountDisplay.innerHTML = '';

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                if (itemConfig.isDynamicTabContent) return;

                const idPrefix = itemConfig.id_prefix;
                const currentName = itemConfig.key;

                const price = (itemConfig.defaults && itemConfig.defaults.price !== undefined) ? itemConfig.defaults.price : '';
                const sets = (itemConfig.defaults && itemConfig.defaults.sets !== undefined) ? itemConfig.defaults.sets : '';

                let priceDisplaySpan = document.getElementById(`${idPrefix}-price-display`);
                let priceLabel = document.getElementById(`${idPrefix}-price-label`);
                let setsDisplaySpan = document.getElementById(`${idPrefix}-sets-display`);
                let setsLabel = document.getElementById(`${idPrefix}-sets-label`);
                let hrElement;

                if (itemConfig.isDynamic) {
                    hrElement = dynamicOpeningDisplay.querySelector(`hr[data-prefix="${idPrefix}"]`);
                    if (!hrElement) {
                        hrElement = document.createElement('hr');
                        hrElement.dataset.prefix = idPrefix;
                        dynamicOpeningDisplay.appendChild(hrElement);
                    }

                    if (!priceLabel) {
                        const group1 = document.createElement('div');
                        group1.className = 'input-group';
                        priceLabel = document.createElement('label');
                        priceLabel.id = `${idPrefix}-price-label`;
                        priceDisplaySpan = document.createElement('span');
                        priceDisplaySpan.id = `${idPrefix}-price-display`;
                        priceDisplaySpan.className = 'display-field';
                        group1.appendChild(priceLabel);
                        group1.appendChild(priceDisplaySpan);
                        dynamicOpeningDisplay.appendChild(group1);
                    }
                    if (!setsLabel) {
                        const group2 = document.createElement('div');
                        group2.className = 'input-group';
                        setsLabel = document.createElement('label');
                        setsLabel.id = `${idPrefix}-sets-label`;
                        setsDisplaySpan = document.createElement('span');
                        setsDisplaySpan.id = `${idPrefix}-sets-display`;
                        setsDisplaySpan.className = 'display-field';
                        group2.appendChild(setsLabel);
                        group2.appendChild(setsDisplaySpan);
                        dynamicOpeningDisplay.appendChild(group2);
                    }
                }

                if (priceDisplaySpan) priceDisplaySpan.textContent = price;
                if (priceLabel) priceLabel.textContent = `${currentName} - 价格`;
                if (setsDisplaySpan) setsDisplaySpan.textContent = sets;
                if (setsLabel) setsLabel.textContent = `${currentName} - ${itemConfig.setsLabel || (itemConfig.hasSets ? '配数' : '')}`;


                let finalPriceNameDisplay = document.getElementById(`final-${idPrefix}-name-display`);
                let finalPriceField = document.getElementById(itemConfig.avgPriceId);

                if (itemConfig.isDynamic) {
                    if (!finalPriceNameDisplay) {
                        const p = document.createElement('p');
                        finalPriceNameDisplay = document.createElement('span');
                        finalPriceNameDisplay.id = `final-${idPrefix}-name-display`;
                        finalPriceField = document.createElement('span');
                        finalPriceField.id = itemConfig.avgPriceId;
                        finalPriceField.className = 'result-field';
                        finalPriceField.textContent = '0.00';

                        p.appendChild(finalPriceNameDisplay);
                        p.append("均价: ");
                        p.appendChild(finalPriceField);
                        p.append(" 元");
                        dynamicFinalDiscountDisplay.appendChild(p);
                    }
                }

                if (finalPriceNameDisplay) finalPriceNameDisplay.textContent = currentName;

                const tabButton = document.querySelector(`.item-tab-button[data-tab="${typeKey}"]`);
                if (tabButton) tabButton.textContent = `【${currentName}】`;

                const tableH3 = document.querySelector(`#table-${typeKey} h3`);
                if (tableH3) {
                    let tooltipSpan = tableH3.querySelector('.tooltip-trigger');
                    if (tooltipSpan) {
                        tableH3.childNodes[0].nodeValue = `${currentName} 排表 `;
                    } else {
                        tableH3.textContent = `${currentName} 排表`;
                    }
                }
            });
        }

        function handleCharacterCountChangeAndCalc(typeKeyChanged) {
            const itemConfig = itemTypes[typeKeyChanged];

            if (!itemConfig || itemConfig.isDynamicTabContent || !itemConfig.hasChars) {
                return;
            }

            const idPrefix = itemConfig.id_prefix;
            const tableBody = document.querySelector(`#data-table-${typeKeyChanged} tbody`);
            const charCountInput = document.getElementById(`item-chars-${idPrefix}`);
            const newCharCount = parseInt(charCountInput.value) || 0;

            if (itemConfig.defaults) {
                itemConfig.defaults.chars = newCharCount.toString();
            }

            if (!tableBody) {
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
                        if (entry.querySelector('.dist-name').value.trim() ||
                            (parseInt(entry.querySelector('.dist-quantity').value) || 0) > 0) {
                            hasData = true;
                        }
                    });
                    const charNameInput = currentRows[i].querySelector('input[placeholder="角色名..."]');
                    if (charNameInput && charNameInput.value.trim()) hasData = true;
                    const adjPriceInput = currentRows[i].querySelector('.adj-price');
                    if (adjPriceInput && (parseFloat(adjPriceInput.value) || 0) !== 0) hasData = true;


                    if (hasData) {
                        if (!confirm(`角色"${charNameInput?.value || `行 ${i + 1}`}" 的排表或调价数据将被删除，确定更改角色数吗？`)) {
                            charCountInput.value = currentRowCount;
                            if (itemConfig.defaults) itemConfig.defaults.chars = currentRowCount.toString();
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
        }

        function calculateAll() {
            updateCalculatorDisplay();
            const inputs = getInputs();

            const singleItemTotal = calculateSingleItemTotal();
            let mainItemsTotal = 0;
            Object.keys(itemTypes).forEach(typeKey => {
                const itemDef = itemTypes[typeKey];
                if (!itemDef.isDynamicTabContent && inputs[typeKey]) {
                    mainItemsTotal += inputs[typeKey].price * inputs[typeKey].sets;
                }
            });

            const pass1Data = inputs['pass1'];
            const pass2Data = inputs['pass2'];
            const passTotalVal = (pass1Data ? pass1Data.price * pass1Data.sets : 0) +
                (pass2Data ? pass2Data.price * pass2Data.sets : 0);

            const totalExcludingPass = mainItemsTotal - passTotalVal + singleItemTotal;
            const totalBeforeDiscount = mainItemsTotal + singleItemTotal;

            document.getElementById('single-item-total').textContent = singleItemTotal.toFixed(2);
            document.getElementById('total-excluding-pass').textContent = totalExcludingPass.toFixed(2);
            document.getElementById('total-before-discount').textContent = totalBeforeDiscount.toFixed(2);

            let allItems = [];
            let itemId = 0;
            const addItemToList = (name, price, count) => {
                for (let i = 0; i < count; i++) {
                    if (price > 0) allItems.push({ id: itemId++, name, price });
                }
            };

            Object.keys(itemTypes).forEach(typeKey => {
                const itemDef = itemTypes[typeKey];
                if (!itemDef.isDynamicTabContent && inputs[typeKey]) {
                    addItemToList(inputs[typeKey].name, inputs[typeKey].price, inputs[typeKey].sets);
                }
            });

            document.querySelectorAll('#data-table-single tbody tr').forEach(row => {
                const name = row.querySelector('input[data-type="kind"]').value;
                const price = parseFloat(row.querySelector('input[data-type="price"]').value) || 0;
                const totalQty = Object.values(getDistributionFromInputs(row)).reduce((a, b) => a + b, 0);
                addItemToList(`单领-${name}`, price, totalQty);
            });

            lastOrderPlan = calculateOrderPlan(allItems, inputs);
            displayOrderPlan(lastOrderPlan, inputs);

            let totalBonusValueForDiscount = 0;
            if (inputs.bonus1.manual_count !== '' && inputs.bonus1.manual_count !== null) {
                totalBonusValueForDiscount += parseFloat(inputs.bonus1.manual_count) * inputs.bonus1.value;
            } else {
                totalBonusValueForDiscount += lastOrderPlan.bonusCounts[1] * inputs.bonus1.value;
            }
            if (inputs.bonus2.manual_count !== '' && inputs.bonus2.manual_count !== null) {
                totalBonusValueForDiscount += parseFloat(inputs.bonus2.manual_count) * inputs.bonus2.value;
            } else {
                totalBonusValueForDiscount += lastOrderPlan.bonusCounts[2] * inputs.bonus2.value;
            }
            if (inputs.bonus3.enabled && inputs.bonus3.manual_count !== '' && inputs.bonus3.manual_count !== null) {
                totalBonusValueForDiscount += parseFloat(inputs.bonus3.manual_count) * inputs.bonus3.value;
            } else if (inputs.bonus3.enabled) {
                totalBonusValueForDiscount += lastOrderPlan.bonusCounts[3] * inputs.bonus3.value;
            }
            document.getElementById('bonus-total-value').textContent = totalBonusValueForDiscount.toFixed(2);

            let currentPrice = totalBeforeDiscount;
            const manjianReductionAmount = (inputs.manjian.threshold > 0 && totalBeforeDiscount >= inputs.manjian.threshold && inputs.manjian.value > 0)
                ? Math.floor(totalBeforeDiscount / inputs.manjian.threshold) * inputs.manjian.value
                : 0;
            let extraDiscountMultiplier = 1;
            inputs.extraDiscounts.forEach(d => extraDiscountMultiplier *= d);
            currentPrice = currentPrice * extraDiscountMultiplier;
            currentPrice = currentPrice - manjianReductionAmount;
            const totalCouponDiscount = (inputs.coupons.c300_20 * 20) + (inputs.coupons.c200_10 * 10) + inputs.coupons.extra;
            currentPrice = currentPrice - totalCouponDiscount;
            currentPrice = currentPrice * inputs.vipDiscount;
            currentPrice = currentPrice * inputs.goldDiscount;
            currentPrice = Math.max(0, currentPrice);
            currentPrice = Math.ceil(currentPrice * 100) / 100;

            const totalAfterDiscountResult = currentPrice + lastOrderPlan.totalShippingFee - totalBonusValueForDiscount;

            document.getElementById('total-after-discount').textContent = totalAfterDiscountResult.toFixed(2);

            // 1. 计算并显示原始的折扣率
            const calculatedFinalDiscountRate = totalBeforeDiscount > 0 ? totalAfterDiscountResult / totalBeforeDiscount : 1;
            document.getElementById('final-discount-rate').textContent = totalBeforeDiscount > 0 ? calculatedFinalDiscountRate.toFixed(4) : 'N/A';

            // 2. 获取有效的折扣率（优先使用自定义的）
            const customDiscountInput = document.getElementById('custom-final-discount');
            const customDiscountVal = customDiscountInput ? parseFloat(customDiscountInput.value) : NaN;

            const effectiveFinalDiscountRate = (customDiscountInput && customDiscountInput.value.trim() !== '' && !isNaN(customDiscountVal) && customDiscountVal > 0)
                ? customDiscountVal
                : calculatedFinalDiscountRate;

            // 3. 使用有效的折扣率进行后续计算
            updateFinalPrices(effectiveFinalDiscountRate, inputs);
            updateBonusGapInfo(totalBeforeDiscount, inputs, lastOrderPlan);
            updateAllTablePrices();
        }

        function calculateSingleItemTotal() {
            let total = 0;
            const singleTableBody = document.querySelector('#data-table-single tbody');
            if (singleTableBody) {
                singleTableBody.querySelectorAll('tr').forEach(row => {
                    const price = parseFloat(row.querySelector('input[data-type="price"]').value) || 0;
                    const distribution = getDistributionFromInputs(row);
                    const quantity = Object.values(distribution).reduce((sum, q) => sum + q, 0);
                    total += price * quantity;
                });
            }
            return total;
        }

        function updateFinalPrices(finalDiscountRate, inputs) {
            if (finalDiscountRate === 'N/A' || isNaN(finalDiscountRate)) finalDiscountRate = 1.0;
            const ceil2 = val => Math.ceil(val * 100) / 100;

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                if (itemConfig.isDynamicTabContent || !inputs[typeKey]) return;

                const itemData = inputs[typeKey];
                const avgPriceId = itemConfig.avgPriceId;

                const finalPriceField = document.getElementById(avgPriceId);
                if (!finalPriceField) {
                    return;
                }

                if (itemConfig.isSticker) {
                    const stickerSingleAvg = (itemData.price / 16) * finalDiscountRate;
                    const stickerPairAvg = (itemData.price / 8) * finalDiscountRate;
                    document.getElementById('final-sticker-single-price').textContent = ceil2(stickerSingleAvg).toFixed(2);
                    finalPriceField.textContent = ceil2(stickerPairAvg).toFixed(2);
                } else {
                    const avgPrice = itemData.chars > 0 ? (itemData.price / itemData.chars) * finalDiscountRate : 0;
                    finalPriceField.textContent = ceil2(avgPrice).toFixed(2);
                }
            });
        }

        function calculateOrderPlan(items, inputs) {
            if (items.length === 0) {
                return { orders: [], totalBonusValue: 0, totalShippingFee: 0, bonusCounts: { 1: 0, 2: 0, 3: 0 }, isolatedOrderInfo: null };
            }

            const getBonusInfoForAmount = (amount) => {
                let bonus = { value: 0, tiers: [], highest_tier: 0 };
                if (inputs.bonus3.enabled && inputs.bonus3.threshold > 0 && amount >= inputs.bonus3.threshold) {
                    bonus.value += inputs.bonus3.value; bonus.tiers.push(3); bonus.highest_tier = 3;
                }
                if (inputs.bonus2.threshold > 0 && amount >= inputs.bonus2.threshold) {
                    bonus.value += inputs.bonus2.value; bonus.tiers.push(2);
                    if (bonus.highest_tier < 2) bonus.highest_tier = 2;
                }
                if (amount > 0.001 && inputs.bonus1.value > 0) {
                    bonus.value += inputs.bonus1.value; bonus.tiers.push(1);
                    if (bonus.highest_tier < 1) bonus.highest_tier = 1;
                }
                bonus.tiers = [...new Set(bonus.tiers)].sort((a, b) => a - b);
                return bonus;
            };
            const getShipping = (amount) => (inputs.shipping.threshold > 0 && amount > 0.001 && amount < inputs.shipping.threshold) ? inputs.shipping.fee : 0;
            const getNetBenefit = (orderTotal) => getBonusInfoForAmount(orderTotal).value - getShipping(orderTotal);
            const getNetBenefitForOrderList = (orderList) => orderList.reduce((sum, order) => sum + getNetBenefit(order.total), 0);

            const solveForKOrders = (k, currentItems) => {
                let orders = Array.from({ length: k }, () => ({ items: [], total: 0 }));
                let sortedItems = [...currentItems].sort((a, b) => b.price - a.price);

                sortedItems.forEach(item => {
                    orders.sort((a, b) => a.total - b.total);
                    orders[0].items.push(item);
                    orders[0].total += item.price;
                });

                for (let iter = 0; iter < items.length * k * 2; iter++) {
                    let moved = false;
                    for (let i = 0; i < k; i++) {
                        for (let j = 0; j < k; j++) {
                            if (i === j) continue;
                            for (let itemIdx = 0; itemIdx < orders[i].items.length; itemIdx++) {
                                const item = orders[i].items[itemIdx];
                                const currentBenefitOfPair = getNetBenefit(orders[i].total) + getNetBenefit(orders[j].total);
                                const newBenefitIfMoved = getNetBenefit(orders[i].total - item.price) + getNetBenefit(orders[j].total + item.price);

                                if (newBenefitIfMoved > currentBenefitOfPair) {
                                    orders[j].items.push(item);
                                    orders[j].total += item.price;
                                    orders[i].items.splice(itemIdx, 1);
                                    orders[i].total -= item.price;
                                    moved = true;
                                    break;
                                }
                            }
                            if (moved) break;
                        }
                        if (moved) break;
                    }
                    if (!moved) break;
                }
                return orders.filter(o => o.items.length > 0);
            };

            const totalValue = items.reduce((sum, item) => sum + item.price, 0);
            const maxK = Math.min(items.length, Math.max(1, Math.floor(totalValue / (inputs.shipping.threshold || 100)) + 3, 7));

            let bestSolution = { orders: [{ items: [...items], total: totalValue }], benefit: -Infinity };
            bestSolution.benefit = getNetBenefitForOrderList(bestSolution.orders);

            for (let k = 1; k <= maxK; k++) {
                let ordersAttempt = solveForKOrders(k, items);
                if (ordersAttempt.reduce((sum, o) => sum + o.items.length, 0) !== items.length && items.length > 0) continue;

                let currentBenefit = getNetBenefitForOrderList(ordersAttempt);
                if (currentBenefit > bestSolution.benefit) {
                    bestSolution = { orders: ordersAttempt, benefit: currentBenefit };
                }
            }

            let skimmedOrdersIntermediate = [];
            let potentialIsolatedItems = [];

            for (const order of bestSolution.orders) {
                if (!order.items || order.items.length === 0) continue;

                let currentOrderItems = [...order.items];
                let currentOrderTotal = order.total;
                const initialBonusInfo = getBonusInfoForAmount(currentOrderTotal);
                const initialShippingFree = getShipping(currentOrderTotal) === 0;

                currentOrderItems.sort((a, b) => a.price - b.price);

                let finalKeptItemsForThisOrder = [...currentOrderItems];

                for (let i = 0; i < finalKeptItemsForThisOrder.length; i++) {
                    const itemToTestSkim = finalKeptItemsForThisOrder[i];
                    const tempTotalWithoutItem = finalKeptItemsForThisOrder.reduce((sum, it) => sum + it.price, 0) - itemToTestSkim.price;

                    if (tempTotalWithoutItem <= 0.001 && finalKeptItemsForThisOrder.length > 1) {
                    } else if (tempTotalWithoutItem <= 0.001 && finalKeptItemsForThisOrder.length === 1) {
                    } else {
                        const newBonusInfoAfterSkim = getBonusInfoForAmount(tempTotalWithoutItem);
                        const newShippingFreeAfterSkim = getShipping(tempTotalWithoutItem) === 0;

                        if (JSON.stringify(newBonusInfoAfterSkim.tiers) === JSON.stringify(initialBonusInfo.tiers) &&
                            newShippingFreeAfterSkim === initialShippingFree) {
                            potentialIsolatedItems.push(itemToTestSkim);
                            finalKeptItemsForThisOrder.splice(i, 1);
                            i--;
                        }
                    }
                }

                if (finalKeptItemsForThisOrder.length > 0) {
                    skimmedOrdersIntermediate.push({ items: finalKeptItemsForThisOrder, total: finalKeptItemsForThisOrder.reduce((s, i) => s + i.price, 0) });
                } else if (order.items.length > 0) {
                    potentialIsolatedItems.push(...order.items);
                }
            }

            let finalOrders = skimmedOrdersIntermediate.filter(o => o.items.length > 0 && o.total > 0.001);
            let isolatedOrderInfo = null;

            if (potentialIsolatedItems.length > 0) {
                const isolatedTotal = potentialIsolatedItems.reduce((sum, item) => sum + item.price, 0);
                const netBenefitOfIsolated = getNetBenefit(isolatedTotal);

                if (netBenefitOfIsolated >= 0 && isolatedTotal > 0.001) {
                    finalOrders.push({ items: [...potentialIsolatedItems], total: isolatedTotal });
                } else if (isolatedTotal > 0.001) {
                    isolatedOrderInfo = { totalAmount: isolatedTotal, itemCount: potentialIsolatedItems.length, items: [...potentialIsolatedItems] };

                    if (finalOrders.length > 0) {
                        finalOrders.sort((a, b) => {
                            const aOver = a.total >= inputs.shipping.threshold;
                            const bOver = b.total >= inputs.shipping.threshold;
                            if (aOver && !bOver) return -1;
                            if (!aOver && bOver) return 1;
                            return a.total - b.total;
                        });
                        let targetOrderIndex = 0;
                        for (let i = 0; i < finalOrders.length; i++) {
                            if (finalOrders[i].total >= inputs.shipping.threshold) {
                                targetOrderIndex = i;
                                break;
                            }
                        }

                        finalOrders[targetOrderIndex].items.push(...potentialIsolatedItems);
                        finalOrders[targetOrderIndex].total += isolatedTotal;
                    } else {
                        finalOrders.push({ items: [...potentialIsolatedItems], total: isolatedTotal });
                    }
                }
            }

            let totalBonusValue = 0, totalShippingFee = 0;
            let bonusCounts = { 1: 0, 2: 0, 3: 0 };
            finalOrders.forEach(order => {
                const bonus = getBonusInfoForAmount(order.total);
                order.bonus = bonus;
                totalBonusValue += bonus.value;
                bonus.tiers.forEach(tier => { if (bonusCounts[tier] !== undefined) bonusCounts[tier]++; });
                order.shipping = getShipping(order.total);
                totalShippingFee += order.shipping;
            });

            return { orders: finalOrders, totalBonusValue, totalShippingFee, bonusCounts, isolatedOrderInfo };
        }

        function displayOrderPlan(plan, inputs) {
            const outputDiv = document.getElementById('order-plan-output');
            if (!plan || !plan.orders || plan.orders.length === 0) {
                outputDiv.textContent = "无商品，无法生成方案。";
                document.getElementById('bonus1-count').textContent = 0;
                document.getElementById('bonus2-count').textContent = 0;
                document.getElementById('bonus3-count').textContent = 0;
                return;
            }

            let html = `最佳方案建议分 ${plan.orders.length} 单（总净收益参考: ${(plan.totalBonusValue - plan.totalShippingFee).toFixed(2)}元）\n\n`;
            plan.orders.sort((a, b) => b.total - a.total).forEach((order, index) => {
                html += `--- 订单 ${index + 1} ---\n`;
                html += `金额: ${order.total.toFixed(2)} 元\n`;
                const itemSummary = {};
                order.items.forEach(item => {
                    itemSummary[item.name] = (itemSummary[item.name] || 0) + 1;
                });
                const itemStrings = Object.entries(itemSummary).map(([name, count]) => `${name} x${count}`);
                html += `商品: ${itemStrings.join(', ')}\n`;
                let bonusText = order.bonus.tiers.length > 0 ? `获得 ${order.bonus.tiers.join('、')} 档特典 (价值 ${order.bonus.value.toFixed(2)} 元)` : "无特典";
                html += `特典: ${bonusText}\n`;
                let shippingText = order.shipping > 0 ? `需要邮费 ${order.shipping.toFixed(2)} 元` : "包邮";
                html += `邮费: ${shippingText}\n\n`;
            });

            html += `--- 方案总结 ---\n`;
            html += `总邮费: ${plan.totalShippingFee.toFixed(2)} 元\n`;
            html += `特典详情 (参考): 一档x${plan.bonusCounts[1]}, 二档x${plan.bonusCounts[2]}, 三档x${plan.bonusCounts[3]}\n`;
            html += `特典总价值 (参考): ${plan.totalBonusValue.toFixed(2)} 元\n`;
            if (plan.isolatedOrderInfo && plan.isolatedOrderInfo.totalAmount > 0) {
                html += `\n注意: 方案中存在 ${plan.isolatedOrderInfo.totalAmount.toFixed(2)} 元的零碎谷 (含 ${plan.isolatedOrderInfo.itemCount} 件商品)，因无法独立产生正净收益，已尝试合并。`;
            }
            outputDiv.textContent = html;

            document.getElementById('bonus1-count').textContent = plan.bonusCounts[1];
            document.getElementById('bonus2-count').textContent = plan.bonusCounts[2];
            document.getElementById('bonus3-count').textContent = plan.bonusCounts[3];
        }

        function updateBonusGapInfo(preDiscountTotalFromUI, inputs, plan) {
            const infoDiv = document.getElementById('bonus-gap-info');
            if (!plan) {
                infoDiv.textContent = '无法生成方案或无商品可规划。';
                return;
            }

            let messages = [];
            const getBonusInfoForAmount = (amount) => {
                let bonus = { value: 0, tiers: [] };
                if (inputs.bonus3.enabled && inputs.bonus3.threshold > 0 && amount >= inputs.bonus3.threshold) {
                    bonus.value += inputs.bonus3.value; bonus.tiers.push(3);
                }
                if (inputs.bonus2.threshold > 0 && amount >= inputs.bonus2.threshold) {
                    bonus.value += inputs.bonus2.value; bonus.tiers.push(2);
                }
                if (amount > 0.001 && inputs.bonus1.value > 0) {
                    bonus.value += inputs.bonus1.value; bonus.tiers.push(1);
                }
                bonus.tiers = [...new Set(bonus.tiers)].sort((a, b) => a - b);
                return bonus;
            };

            if (plan.isolatedOrderInfo && plan.isolatedOrderInfo.totalAmount > 0) {
                const { totalAmount, itemCount } = plan.isolatedOrderInfo;
                messages.push(`当前凑单方案存在 ${totalAmount.toFixed(2)} 元的零碎谷 (含${itemCount}件商品)，已尝试合并到其他订单。`);

                const allAvailableTiersForIsolated = [];
                if (inputs.shipping.threshold > 0 && totalAmount < inputs.shipping.threshold) {
                    allAvailableTiersForIsolated.push({ level_desc: `包邮 (${inputs.shipping.threshold.toFixed(2)}元)`, threshold: inputs.shipping.threshold, level: 0.5 });
                }
                if (inputs.bonus1.value > 0) {
                    const thresholdForB1AndShipping = inputs.shipping.threshold > 0 ? Math.max(0.01, inputs.shipping.threshold) : 0.01;
                    if (totalAmount < thresholdForB1AndShipping) {
                        allAvailableTiersForIsolated.push({ level_desc: `一档特典 (+包邮 if applicable)`, threshold: thresholdForB1AndShipping, level: 1 });
                    }
                }
                if (inputs.bonus2.threshold > 0 && totalAmount < inputs.bonus2.threshold) {
                    allAvailableTiersForIsolated.push({ level: 2, threshold: inputs.bonus2.threshold, level_desc: "二档" });
                }
                if (inputs.bonus3.enabled && inputs.bonus3.threshold > 0 && totalAmount < inputs.bonus3.threshold) {
                    allAvailableTiersForIsolated.push({ level: 3, threshold: inputs.bonus3.threshold, level_desc: "三档" });
                }
                allAvailableTiersForIsolated.sort((a, b) => a.threshold - b.threshold);

                const nextTierForIsolated = allAvailableTiersForIsolated.find(t => t.threshold > totalAmount);
                if (nextTierForIsolated) {
                    const gap = nextTierForIsolated.threshold - totalAmount;
                    messages.push(` -> 这部分零碎谷距离独立成单并达到"${nextTierForIsolated.level_desc}"还差 ${gap.toFixed(2)}元。`);
                } else if (getBonusInfoForAmount(totalAmount).value - ((inputs.shipping.threshold > 0 && totalAmount < inputs.shipping.threshold) ? inputs.shipping.fee : 0) < 0) {
                    messages.push(` -> 这部分零碎谷即使独立也无法产生正净收益。`);
                }
            }

            plan.orders.forEach((order, index) => {
                const currentOrderBonusInfo = getBonusInfoForAmount(order.total);
                const allAvailableTiersForOrder = [];
                if (inputs.shipping.threshold > 0 && order.shipping > 0 && order.total < inputs.shipping.threshold) {
                    allAvailableTiersForOrder.push({ level: 0.5, threshold: inputs.shipping.threshold, name: "包邮" });
                }
                if (inputs.bonus2.threshold > 0 && !currentOrderBonusInfo.tiers.includes(2) && order.total < inputs.bonus2.threshold) {
                    allAvailableTiersForOrder.push({ level: 2, threshold: inputs.bonus2.threshold, name: "二档" });
                }
                if (inputs.bonus3.enabled && inputs.bonus3.threshold > 0 && !currentOrderBonusInfo.tiers.includes(3) && order.total < inputs.bonus3.threshold) {
                    allAvailableTiersForOrder.push({ level: 3, threshold: inputs.bonus3.threshold, name: "三档" });
                }
                allAvailableTiersForOrder.sort((a, b) => a.threshold - b.threshold);

                const nextTierForOrder = allAvailableTiersForOrder[0];

                if (nextTierForOrder) {
                    const gap = nextTierForOrder.threshold - order.total;
                    if (gap > 0.001) {
                        messages.push(`订单 ${index + 1} (${order.total.toFixed(2)}元) 距离更高档(${nextTierForOrder.name}特典/包邮, ${nextTierForOrder.threshold.toFixed(2)}元)还差 ${gap.toFixed(2)}元。`);
                    }
                }
            });

            if (messages.length === 0 && plan.orders.length > 0) {
                messages.push("所有订单均已满足所有可用特典门槛或无更高门槛/包邮。");
            } else if (plan.orders.length === 0 && (!plan.isolatedOrderInfo || plan.isolatedOrderInfo.totalAmount === 0)) {
                messages.push("无商品或订单，无法提供凑单建议。");
            }

            infoDiv.textContent = messages.join('\n');
        }
