/* 汇总、余量与复制 */

        function escapeHtml(text) {
            return String(text).replace(/[&<>'"]/g, char => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[char]));
        }

        function handlePaidCheckboxChange(checkboxElement) {
            const personCard = checkboxElement.closest('.summary-person-card');
            if (!personCard) return;
            personCard.classList.toggle('is-paid', checkboxElement.checked);

            const personKey = checkboxElement.dataset.personKey;
            if (personKey) {
                if (checkboxElement.checked) summaryPaidStatusMap[personKey] = true;
                else delete summaryPaidStatusMap[personKey];
            }

            if (typeof saveData === 'function') {
                saveData(true, false);
            }
        }

        function getPersonPaidKey(personName) {
            return encodeURIComponent(String(personName));
        }

        function calculateSummary() {
            const totalBill = {};
            const totalItems = {};
            const inputs = getInputs();

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                table.querySelectorAll('tbody tr').forEach(row => {
                    let priceForBilling = parseFloat(row.querySelector('.final-price').textContent);
                    const distribution = getDistributionFromInputs(row);
                    let itemName;
                    const currentItemNameFromConfig = inputs[typeKey] ? inputs[typeKey].name : itemConfig.key;

                    if (typeKey === 'single') {
                        const charNameInput = row.querySelector('input[placeholder="角色名..."]');
                        const charName = charNameInput ? charNameInput.value.trim() : '';
                        const kindInput = row.querySelector('input[data-type="kind"]');
                        const kind = kindInput ? kindInput.value.trim() : '';
                        itemName = charName ? `${charName}-${kind}` : kind;
                    } else if (typeKey === 'bonus') {
                        const tierName = row.querySelector('input[data-type="kind"]').value;
                        const customName = row.querySelector('.custom-kind').value;
                        itemName = customName ? `${tierName} - ${customName}` : tierName;
                    } else if (itemConfig.isSticker) {
                        const charName = row.querySelector('input[type="text"]').value || `角色${row.dataset.index}`;
                        const status = row.querySelector('.sticker-status').textContent;
                        itemName = `${currentItemNameFromConfig}-${charName} (${status})`;
                    } else {
                        const charNameInput = row.querySelector('input[placeholder="角色名..."]');
                        const charName = charNameInput ? (charNameInput.value || `角色${row.dataset.index}`) : `项目${row.dataset.index}`;
                        itemName = `${currentItemNameFromConfig}-${charName}`;
                    }

                    for (const person in distribution) {
                        totalBill[person] = (totalBill[person] || 0) + (priceForBilling * distribution[person]);
                        if (!totalItems[person]) totalItems[person] = [];
                        totalItems[person].push(`${itemName} x ${distribution[person]}`);
                    }
                });
            });
            const billOutput = document.getElementById('total-bill-output');
            const paidStatusMap = { ...(summaryPaidStatusMap || {}) };
            billOutput.querySelectorAll('.paid-checkbox').forEach(checkbox => {
                const personKey = checkbox.dataset.personKey;
                if (!personKey) return;
                if (checkbox.checked) paidStatusMap[personKey] = true;
                else delete paidStatusMap[personKey];
            });
            summaryPaidStatusMap = paidStatusMap;

            const emptySummaryMsg = '请先在各分表中填写排表信息。';
            let billText = '';
            let actualTotal = 0;
            const sortedBillEntries = Object.entries(totalBill).sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'));
            if (sortedBillEntries.length === 0) {
                billText = emptySummaryMsg;
                billOutput.textContent = billText;
            } else {
                const billCardsHtml = sortedBillEntries.map(([person, amount]) => {
                    actualTotal += amount;
                    const personPaidKey = getPersonPaidKey(person);
                    const isPaid = !!paidStatusMap[personPaidKey];
                    const safePerson = escapeHtml(person);
                    return `<div class="summary-person-card ${isPaid ? 'is-paid' : ''}"><div class="summary-person-card-header"><div class="summary-person-name">${safePerson}</div><label class="summary-paid-checkbox"><input type="checkbox" class="paid-checkbox" data-person-key="${personPaidKey}" ${isPaid ? 'checked' : ''} onchange="handlePaidCheckboxChange(this)">已付款</label></div><div class="summary-person-amount">${amount.toFixed(2)} 元</div></div>`;
                }).join('');

                billText = sortedBillEntries.map(([person, amount]) => `${person}: ${amount.toFixed(2)} 元`).join('\n');
                billOutput.innerHTML = `<div class="summary-person-grid">${billCardsHtml}</div>`;
            }
            billOutput.dataset.plainText = billText;

            const itemsOutput = document.getElementById('total-items-output');
            let itemsText = '';
            const sortedItemPersons = Object.keys(totalItems).sort((a, b) => a.localeCompare(b, 'zh-CN'));
            if (sortedItemPersons.length === 0) {
                itemsText = emptySummaryMsg;
                itemsOutput.textContent = itemsText;
            } else {
                const itemsCardsHtml = sortedItemPersons.map(person => {
                    const personItems = totalItems[person] || [];
                    const itemListHtml = personItems.map(item => `<li>${escapeHtml(item)}</li>`).join('');
                    return `<div class="summary-person-card"><div class="summary-person-name">${escapeHtml(person)}</div><ul class="summary-item-list">${itemListHtml}</ul></div>`;
                }).join('');

                itemsText = sortedItemPersons.map(person => `--- ${person} ---\n${(totalItems[person] || []).join('\n')}`).join('\n\n');
                itemsOutput.innerHTML = `<div class="summary-person-grid">${itemsCardsHtml}</div>`;
            }
            itemsOutput.dataset.plainText = itemsText;

            const totalAfterDiscount = parseFloat(document.getElementById('total-after-discount').textContent) || 0;
            const totalBonusValue = parseFloat(document.getElementById('bonus-total-value').textContent) || 0;
            const expectedTotal = totalAfterDiscount + totalBonusValue;
            document.getElementById('expected-total').textContent = expectedTotal.toFixed(2);
            document.getElementById('actual-total').textContent = actualTotal.toFixed(2);
            const diff = expectedTotal - actualTotal;
            const diffEl = document.getElementById('check-diff');
            if (Math.abs(diff) < 0.02) { diffEl.textContent = '✅ 核对成功！账平啦！'; diffEl.style.color = 'var(--success-color)'; }
            else { diffEl.textContent = `⚠️ 核对失败！差额: ${diff.toFixed(2)} 元。请检查调价、排表数量或最终折扣计算。`; diffEl.style.color = 'var(--accent-color)'; }
            updateRemainingTable(); // 自动更新余量表
        }

        function updateAllRemainingQuantities() {
            const inputs = getInputs();
            const baseQuantities = {
                bonus1: (inputs.bonus1.manual_count !== '' && inputs.bonus1.manual_count !== null) ? parseFloat(inputs.bonus1.manual_count) : (lastOrderPlan?.bonusCounts[1] || 0),
                bonus2: (inputs.bonus2.manual_count !== '' && inputs.bonus2.manual_count !== null) ? parseFloat(inputs.bonus2.manual_count) : (lastOrderPlan?.bonusCounts[2] || 0),
                bonus3: (inputs.bonus3.enabled && inputs.bonus3.manual_count !== '' && inputs.bonus3.manual_count !== null) ? parseFloat(inputs.bonus3.manual_count) : (inputs.bonus3.enabled ? (lastOrderPlan?.bonusCounts[3] || 0) : 0),
            };

            Object.keys(itemTypes).forEach(typeKey => {
                const itemDef = itemTypes[typeKey];
                if (!itemDef.isDynamicTabContent && inputs[typeKey] && typeof inputs[typeKey].sets !== 'undefined') {
                    baseQuantities[typeKey] = inputs[typeKey].sets;
                }
            });

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];

                if (itemConfig.isDynamicTabContent && typeKey !== 'bonus') return;

                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                table.querySelectorAll('tbody tr').forEach(row => {
                    let baseQuantityForRow = 0;
                    if (typeKey === 'bonus') {
                        const tierText = row.querySelector('input[data-type="kind"]')?.value || '';
                        if (tierText.includes('一档')) baseQuantityForRow = baseQuantities.bonus1;
                        else if (tierText.includes('二档')) baseQuantityForRow = baseQuantities.bonus2;
                        else if (tierText.includes('三档')) baseQuantityForRow = baseQuantities.bonus3;
                    } else if (baseQuantities[typeKey] !== undefined) {
                        baseQuantityForRow = baseQuantities[typeKey] || 0;
                    }

                    const distribution = getDistributionFromInputs(row);
                    const totalDistributed = Object.values(distribution).reduce((sum, q) => sum + q, 0);
                    const remaining = baseQuantityForRow - totalDistributed;
                    const remainingCell = row.querySelector('.remaining-quantity');
                    if (remainingCell) remainingCell.textContent = remaining;
                });
            });
        }

        function updateRemainingTable() {
            const outputDiv = document.getElementById('remaining-output');
            const inputs = getInputs();

            // 更新所有余量数值（确保数据是最新的）
            updateAllRemainingQuantities();

            const remainingData = {};

            // 遍历所有商品类型
            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];

                // 只跳过'single'，因为它没有余量概念
                if (typeKey === 'single') return;

                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                const currentItemName = itemConfig.key;
                if (!remainingData[currentItemName]) {
                    remainingData[currentItemName] = [];
                }

                table.querySelectorAll('tbody tr').forEach(row => {
                    const remainingCell = row.querySelector('.remaining-quantity');
                    if (!remainingCell) return;

                    const remainingValue = remainingCell.textContent.trim();
                    if (remainingValue === 'N/A' || remainingValue === '') return;

                    const remainingNum = parseFloat(remainingValue);
                    if (isNaN(remainingNum) || remainingNum === 0) return; // 只显示非零余量

                    // 获取价格信息
                    const finalPriceCell = row.querySelector('.final-price');
                    const price = finalPriceCell ? (parseFloat(finalPriceCell.textContent) || 0) : 0;

                    let itemIdentifier = '';

                    if (typeKey === 'bonus') {
                        const tierInput = row.querySelector('input[data-type="kind"]');
                        const customKind = row.querySelector('.custom-kind')?.value;
                        const tierText = tierInput ? tierInput.value : '未知特典';
                        itemIdentifier = customKind ? `${tierText} - ${customKind}` : tierText;
                    } else if (typeKey === 'single') {
                        const kindInput = row.querySelector('input[data-type="kind"]');
                        itemIdentifier = kindInput ? kindInput.value : '未知种类';
                    } else {
                        const charNameInput = row.querySelector('input[placeholder="角色名..."]');
                        itemIdentifier = charNameInput ? (charNameInput.value || `角色${row.dataset.index}`) : `项目${row.dataset.index}`;
                    }

                    remainingData[currentItemName].push({
                        name: itemIdentifier,
                        price: price,
                        remaining: remainingNum
                    });
                });
            });

            // 生成HTML输出
            let html = '';
            let hasAnyRemaining = false;

            Object.keys(remainingData).forEach(itemTypeName => {
                const items = remainingData[itemTypeName];
                if (items.length === 0) return;

                hasAnyRemaining = true;
                html += `<div class="calc-section" style="margin-bottom: 20px;">`;
                html += `<h3 style="margin-top: 0;">${itemTypeName}</h3>`;
                html += `<table style="width: 100%; border-collapse: collapse; margin-top: 10px;">`;
                html += `<thead><tr>`;
                html += `<th style="text-align: left; padding: 8px; background-color: var(--highlight-bg); border: 1px solid var(--border-color);">项目</th>`;
                html += `<th style="text-align: center; padding: 8px; background-color: var(--highlight-bg); border: 1px solid var(--border-color); width: 100px;">价格</th>`;
                html += `<th style="text-align: center; padding: 8px; background-color: var(--highlight-bg); border: 1px solid var(--border-color); width: 100px;">余量</th>`;
                html += `</tr></thead>`;
                html += `<tbody>`;

                items.forEach(item => {
                    const remainingClass = item.remaining > 0 ? 'style="color: var(--success-color); font-weight: bold;"' :
                        item.remaining < 0 ? 'style="color: var(--accent-color); font-weight: bold;"' : '';
                    html += `<tr>`;
                    html += `<td style="padding: 8px; border: 1px solid var(--border-color);">${item.name}</td>`;
                    html += `<td style="text-align: center; padding: 8px; border: 1px solid var(--border-color);">${item.price.toFixed(2)}</td>`;
                    html += `<td style="text-align: center; padding: 8px; border: 1px solid var(--border-color);" ${remainingClass}>${item.remaining}</td>`;
                    html += `</tr>`;
                });

                html += `</tbody></table></div>`;
            });

            if (!hasAnyRemaining) {
                html = '<p style="color: var(--light-text-color); text-align: center; font-style: italic; margin-top: 20px;">暂无余量数据，或所有商品余量均为0。</p>';
            }

            outputDiv.innerHTML = html;
        }

        function copyToClipboard(elementId, buttonElement) {
            const element = document.getElementById(elementId);
            if (!element) return;

            let textToCopy = (element.dataset && element.dataset.plainText) ? element.dataset.plainText : (element.innerText || element.textContent);

            // 对于HTML表格，提取纯文本（仅在没有预设纯文本时）
            if (!(element.dataset && element.dataset.plainText) && element.querySelector('table')) {
                textToCopy = '';
                const tables = element.querySelectorAll('table');
                const headers = element.querySelectorAll('h3');

                let headerIndex = 0;
                tables.forEach(table => {
                    if (headers[headerIndex]) {
                        textToCopy += headers[headerIndex].textContent.trim() + '\n';
                        headerIndex++;
                    }

                    table.querySelectorAll('tr').forEach(row => {
                        const cells = row.querySelectorAll('th, td');
                        const rowText = Array.from(cells).map(cell => cell.textContent.trim()).join('\t');
                        textToCopy += rowText + '\n';
                    });
                    textToCopy += '\n';
                });
            }

            navigator.clipboard.writeText(textToCopy).then(() => {
                const originalText = buttonElement.textContent;
                buttonElement.textContent = '✅ 已复制';
                buttonElement.classList.add('copied');

                setTimeout(() => {
                    buttonElement.textContent = originalText;
                    buttonElement.classList.remove('copied');
                }, 2000);
            }).catch(err => {
                console.error('复制失败:', err);
                alert('复制失败，请手动选择并复制。');
            });
        }
