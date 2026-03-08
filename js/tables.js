/* 排表与行编辑相关 */

        function generateTables(savedTableRows) {
            const tabsContainer = document.getElementById('item-tabs');
            const tablesContainer = document.getElementById('item-tables-container');
            tabsContainer.innerHTML = '';
            tablesContainer.innerHTML = '';

            let currentOrderedTabs = [...orderedTypesForTabs];
            currentOrderedTabs = currentOrderedTabs.filter(typeKey => itemTypes[typeKey]);

            Object.keys(itemTypes).forEach(typeKey => {
                if (!currentOrderedTabs.includes(typeKey)) {
                    if (itemTypes[typeKey].isDynamicTabContent) {
                        currentOrderedTabs.push(typeKey);
                    } else {
                        const insertBeforeIdx = currentOrderedTabs.findIndex(k => itemTypes[k] && itemTypes[k].isDynamicTabContent);
                        if (insertBeforeIdx !== -1) currentOrderedTabs.splice(insertBeforeIdx, 0, typeKey);
                        else currentOrderedTabs.push(typeKey);
                    }
                }
            });
            orderedTypesForTabs = [...new Set(currentOrderedTabs)];

            let firstItemTabKey = null;

            orderedTypesForTabs.forEach((typeKey) => {
                const itemConfig = itemTypes[typeKey];
                if (!itemConfig) return;

                if (firstItemTabKey === null) firstItemTabKey = typeKey;

                const idPrefix = itemConfig.id_prefix;
                const defaults = itemConfig.defaults || { name: itemConfig.key, price: '', chars: '', sets: '' };

                let currentDisplayName = defaults.name || itemConfig.key;
                let currentPrice = defaults.price;
                let currentChars = defaults.chars;
                let currentSets = defaults.sets;

                const button = document.createElement('button');
                button.className = `item-tab-button`;
                button.textContent = `【${currentDisplayName}】`;
                button.dataset.tab = typeKey;
                button.onclick = () => showItemTab(typeKey);
                tabsContainer.appendChild(button);

                const tableDiv = document.createElement('div');
                tableDiv.id = `table-${typeKey}`;
                tableDiv.className = `item-tab-content`;

                let configHTML = '';
                if (!itemConfig.isDynamicTabContent) {
                    configHTML += `<div class="item-config-header">
                <div class="input-group"><label>商品名</label><input type="text" id="item-name-${idPrefix}" value="${currentDisplayName}" oninput="updateItemConfigAndRecalculate('${typeKey}')"></div>
                <div class="input-group"><label>价格</label><input type="number" id="item-price-${idPrefix}" value="${currentPrice}" oninput="updateItemConfigAndRecalculate('${typeKey}')"></div>`;
                    if (itemConfig.hasChars) {
                        configHTML += `<div class="input-group"><label>角色数</label><input type="number" id="item-chars-${idPrefix}" value="${currentChars}" min="0" oninput="handleCharacterCountChangeAndCalc('${typeKey}')"></div>`;
                    }
                    if (itemConfig.hasSets) {
                        configHTML += `<div class="input-group"><label>${itemConfig.setsLabel || '配数'}</label><input type="number" id="item-sets-${idPrefix}" value="${currentSets}" min="0" oninput="updateItemConfigAndRecalculate('${typeKey}')"></div>`;
                    }
                    if (itemConfig.isDynamic) {
                        configHTML += `<button class="remove-btn-text" style="font-size:1em; padding:5px; background-color:var(--accent-color); color:white; border-radius:4px;" onclick="removeDynamicItemType('${typeKey}')">删除此商品类型</button>`;
                    }
                    configHTML += `</div>`;
                }

                let tableTitle = `${currentDisplayName} 排表`;
                let tableHTMLContent = `<div class="table-scroll-wrapper"><table id="data-table-${typeKey}"><thead><tr>`;
                if (itemConfig.isSticker) tableHTMLContent += `<th class="col-name">角色/种类</th><th class="col-status">状态</th><th class="col-value">均价</th><th class="col-value">调价 <span id="调价提醒-${typeKey}" class="warning-text"></span></th><th class="col-value">终价</th><th class="col-distribution">排表</th><th class="col-value">余量</th><th class="col-operation">操作</th>`;
                else if (typeKey === 'bonus') tableHTMLContent += `<th class="col-name">档次</th><th class="col-name">种类</th><th class="col-value">价值</th><th class="col-value">调价 <span id="调价提醒-${typeKey}" class="warning-text"></span></th><th class="col-value">终价</th><th class="col-distribution">排表</th><th class="col-value">余量</th><th class="col-operation">操作</th>`;
                else if (typeKey === 'single') tableHTMLContent += `<th class="col-name">角色</th><th class="col-name">种类</th><th class="col-value">原价</th><th class="col-value">折后价</th><th class="col-distribution">排表</th><th class="col-operation">操作</th>`;
                else tableHTMLContent += `<th class="col-name">角色</th><th class="col-value">均价</th><th class="col-value">调价 <span id="调价提醒-${typeKey}" class="warning-text"></span></th><th class="col-value">终价</th><th class="col-distribution">排表</th><th class="col-value">余量</th>`;

                tableHTMLContent += `</tr></thead><tbody></tbody></table></div>`;

                if (itemConfig.isDynamicTabContent) {
                    tableHTMLContent += `<button class="add-row-btn" onclick="addDynamicRow('${typeKey}')">添加一行</button>`;
                }
                tableHTMLContent += `<button onclick="calculatePageBill('${typeKey}')">计算本页肾表</button><div id="page-bill-${typeKey}" class="info-text" style="white-space: pre-wrap;"></div>`;

                tableDiv.innerHTML = configHTML + `<h3>${tableTitle}</h3>` + tableHTMLContent;
                tablesContainer.appendChild(tableDiv);

                const tableBody = document.querySelector(`#data-table-${typeKey} tbody`);
                const currentSavedTableRowsForType = savedTableRows ? savedTableRows[itemConfig.key] : null;

                if (currentSavedTableRowsForType && currentSavedTableRowsForType.length > 0) {
                    currentSavedTableRowsForType.forEach((rowData, i) => {
                        const newRow = tableBody.insertRow();
                        populateTableRow(newRow, typeKey, i, rowData);
                    });
                }

                if (!itemConfig.isDynamicTabContent && itemConfig.hasChars) {
                    const targetCharCount = parseInt(itemConfig.defaults.chars) || 0;
                    const currentRowCount = tableBody.rows.length;
                    if (targetCharCount > currentRowCount) {
                        for (let i = currentRowCount; i < targetCharCount; i++) {
                            const newRow = tableBody.insertRow();
                            populateTableRow(newRow, typeKey, i, {});
                        }
                    }
                } else if (typeKey === 'single' && (!currentSavedTableRowsForType || currentSavedTableRowsForType.length === 0)) {
                    addDefaultSingleItems();
                }
            });

            const addNewButton = document.createElement('button');
            addNewButton.textContent = '+ 新增商品类型';
            addNewButton.className = 'item-tab-button add-new-item-type-btn';
            addNewButton.onclick = addNewCustomItemType;
            tabsContainer.appendChild(addNewButton);

            if (firstItemTabKey) {
                showItemTab(firstItemTabKey);
            } else if (orderedTypesForTabs.length > 0) {
                const firstValidTab = orderedTypesForTabs.find(key => itemTypes[key]);
                if (firstValidTab) showItemTab(firstValidTab);
            }
        }

        function populateTableRow(row, typeKey, index, data) {
            const itemConfig = itemTypes[typeKey];
            row.dataset.type = typeKey;
            row.dataset.index = index;
            row.dataset.splitCount = data.splitCount || 1;
            const onInputDist = 'oninput="updateAllRemainingQuantities()"';
            const onKeyDown = `handleDistroInput(event, '${typeKey}')`;

            const distCellContent = (distDataArray = []) => {
                let content = `<div class="distribution-container">`;
                let currentDistData = Array.isArray(distDataArray) ? distDataArray : [];
                if (currentDistData.length === 0) {
                    currentDistData = [{ name: '', quantity: '' }];
                }
                currentDistData.forEach(d => {
                    const currentName = (typeof d === 'object' && d !== null && d.name !== undefined) ? d.name : '';
                    const currentQuantity = (typeof d === 'object' && d !== null && d.quantity !== undefined) ? d.quantity : '';
                    content += `<div class="dist-entry"><input type="text" class="dist-name" placeholder="名字" value="${currentName}" onkeydown="${onKeyDown}"><input type="number" class="dist-quantity" placeholder="数量" min="0" value="${currentQuantity}" onkeydown="${onKeyDown}" ${onInputDist}><button type="button" class="remove-btn-text" onclick="removeDistributionEntry(this, '${typeKey}')">×</button></div>`;
                });
                content += `</div><button type="button" class="add-btn-text" onclick="addDistributionEntry(this, '${typeKey}')">+</button>`;
                return content;
            };

            let rowHTML = '';
            const distributionCellClass = 'class="distribution-cell col-distribution"';

            if (itemConfig.isSticker) {
                const isSplit = data.status?.includes('单张');
                rowHTML = `<td class="col-name"><input type="text" placeholder="角色名..." value="${data.charName || ''}"></td><td class="col-status sticker-status">${data.status || '一对'}</td><td class="col-value avg-price">0.00</td><td class="col-value"><input type="number" class="adj-price" value="${data.adjPrice || 0}" oninput="updateRowPrice('${typeKey}', this)"></td><td class="col-value final-price">0.00</td><td ${distributionCellClass}>${distCellContent(data.distribution)}</td><td class="col-value remaining-quantity">N/A</td><td class="col-operation"><button class="split-btn" onclick="splitSticker(this.parentElement.parentElement, ${index}, '${typeKey}')">${isSplit ? '-' : '拆分'}</button></td>`;
            } else if (typeKey === 'bonus') {
                const isCurrentlySplittable = (parseInt(data.splitCount || 1) === 1);
                rowHTML = `<td class="col-name"><input type="text" data-type="kind" value="${data.tier || ''}" readonly></td><td class="col-name"><input type="text" class="custom-kind" placeholder="自定义种类名..." value="${data.customKind || ''}"></td><td class="col-value"><input type="number" data-type="price" value="${data.priceForDisplay || '0.00'}" readonly></td><td class="col-value"><input type="number" class="adj-price" value="${data.adjPrice || 0}" oninput="updateRowPrice('${typeKey}', this)"></td><td class="col-value final-price">0.00</td><td ${distributionCellClass}>${distCellContent(data.distribution)}</td><td class="col-value remaining-quantity">N/A</td><td class="col-operation">${isCurrentlySplittable ? `<button class="split-btn" onclick="splitBonusRow(this, '${typeKey}')">拆分</button>` : ''}<button type="button" class="remove-btn-text" onclick="this.closest('tr').remove();">×</button></td>`;
            } else if (typeKey === 'single') {
                rowHTML = `<td class="col-name"><input type="text" placeholder="角色名..." value="${data.charName || ''}"></td><td class="col-name"><input type="text" data-type="kind" value="${data.kind || ''}"></td><td class="col-value"><input type="number" data-type="price" value="${data.price || 0}"></td><td class="col-value final-price">0.00</td><td ${distributionCellClass}>${distCellContent(data.distribution)}</td><td class="col-operation"><button type="button" class="remove-btn-text" onclick="this.parentElement.parentElement.remove();">×</button></td>`;
            } else {
                rowHTML = `<td class="col-name"><input type="text" placeholder="角色名..." value="${data.charName || ''}"></td><td class="col-value avg-price">0.00</td><td class="col-value"><input type="number" class="adj-price" value="${data.adjPrice || 0}" oninput="updateRowPrice('${typeKey}', this)"></td><td class="col-value final-price">0.00</td><td ${distributionCellClass}>${distCellContent(data.distribution)}</td><td class="col-value remaining-quantity">N/A</td>`;
            }
            row.innerHTML = rowHTML;
        }

        function addDynamicRow(typeKey) {
            const itemConfig = itemTypes[typeKey];
            const tableBody = document.querySelector(`#data-table-${typeKey} tbody`);
            if (!tableBody) return;
            const newIndex = tableBody.rows.length;
            const newRow = tableBody.insertRow();
            if (typeKey === 'bonus') populateTableRow(newRow, typeKey, newIndex, { tier: '自定义特典', customKind: '', priceForDisplay: '0.00', splitCount: 1 });
            else populateTableRow(newRow, typeKey, newIndex, {});
        }

        function addDefaultSingleItems() {
            const defaultItems = [
                { charName: '', kind: '皮肤吧唧', price: 20 },
                { charName: '', kind: '皮肤吧唧', price: 20 },
                { charName: '', kind: '皮肤吧唧', price: 20 },
                { charName: '', kind: '精一立牌', price: 50 },
                { charName: '', kind: '精一立牌', price: 50 },
                { charName: '', kind: '精一立牌', price: 50 },
                { charName: '', kind: '吧唧组', price: 30 },
                { charName: '', kind: '吧唧组', price: 30 },
                { charName: '', kind: '吧唧组', price: 30 },
                { charName: '', kind: '皮肤挂件', price: 35 },
                { charName: '', kind: '皮肤挂件', price: 35 }
            ];
            const tableBody = document.querySelector('#data-table-single tbody');
            if (!tableBody) return;
            tableBody.innerHTML = '';
            defaultItems.forEach((item, index) => {
                const newRow = tableBody.insertRow();
                populateTableRow(newRow, 'single', index, item);
            });
        }

        function handleDistroInput(event, typeKey) {
            if (event.key === 'Enter') {
                event.preventDefault();
                addDistributionEntry(event.target, typeKey);
            }
        }

        function addDistributionEntry(element, typeKey) {
            const container = element.closest('.distribution-cell').querySelector('.distribution-container');
            const onInput = 'oninput="updateAllRemainingQuantities()"';
            const onKeyDown = `handleDistroInput(event, '${typeKey}')`;
            const newEntry = document.createElement('div');
            newEntry.className = 'dist-entry';
            newEntry.innerHTML = `<input type="text" class="dist-name" placeholder="名字" onkeydown="${onKeyDown}"><input type="number" class="dist-quantity" placeholder="数量" min="0" value="" onkeydown="${onKeyDown}" ${onInput}><button type="button" class="remove-btn-text" onclick="removeDistributionEntry(this, '${typeKey}')">×</button>`;
            container.appendChild(newEntry);
            newEntry.querySelector('.dist-name').focus();
            updateAllRemainingQuantities();
        }

        function removeDistributionEntry(button, typeKey) {
            const entry = button.parentElement;
            const container = entry.parentElement;
            entry.remove();
            if (container.children.length === 0) addDistributionEntry(container.nextElementSibling, typeKey);
            updateAllRemainingQuantities();
        }

        function splitSticker(row, index, typeKey) {
            const isPair = row.querySelector('.sticker-status').textContent === '一对';
            if (isPair) {
                row.querySelector('.sticker-status').textContent = '单张 (1/2)';
                row.querySelector('.split-btn').textContent = '-';

                const newRowEl = document.createElement('tr');
                populateTableRow(newRowEl, typeKey, `${index}-2`, { status: '单张 (2/2)' });

                row.after(newRowEl);

                const newRowInDOM = row.nextElementSibling;
                if (newRowInDOM) {
                    newRowInDOM.querySelector('.split-btn').textContent = '合并';
                    newRowInDOM.querySelector('.split-btn').onclick = () => mergeSticker(row, newRowInDOM, typeKey);
                }
            }
            updateAllTablePrices();
        }

        function mergeSticker(row1, row2, typeKey) {
            row1.querySelector('.sticker-status').textContent = '一对';
            row1.querySelector('.split-btn').textContent = '拆分';
            const originalIndex = parseInt(row1.dataset.index.split('-')[0]);
            row1.querySelector('.split-btn').onclick = () => splitSticker(row1, originalIndex, typeKey);
            row2.remove();
            updateAllTablePrices();
        }

        function splitBonusRow(button, typeKey) {
            const row = button.closest('tr');
            const tierInput = row.querySelector('input[data-type="kind"]');
            const baseTierText = tierInput.value.split(' (')[0];
            const customKind = row.querySelector('.custom-kind')?.value || '';
            const parts = parseInt(prompt(`将“${baseTierText} - ${customKind || '未命名'}”拆分成几份？`, "2"), 10);
            if (!parts || parts < 2) return;
            const inputs = getInputs();
            let fullOriginalValue = 0;
            if (baseTierText.includes('一档')) fullOriginalValue = inputs.bonus1.value;
            else if (baseTierText.includes('二档')) fullOriginalValue = inputs.bonus2.value;
            else if (baseTierText.includes('三档') && inputs.bonus3.enabled) fullOriginalValue = inputs.bonus3.value;
            const splitValue = fullOriginalValue / parts;
            const baseIndex = row.dataset.index;
            const originalRowIndex = row.rowIndex;
            for (let i = 0; i < parts; i++) {
                const newRow = row.parentElement.insertRow(originalRowIndex + i);
                populateTableRow(newRow, typeKey, `${baseIndex}-${i}`, { tier: `${baseTierText} (${i + 1}/${parts})`, customKind: customKind, priceForDisplay: splitValue.toFixed(2), splitCount: parts });
            }
            row.remove();
            updateAllTablePrices();
        }

        function updateAllTablePrices() {
            // 获取有效的折扣率（优先使用自定义的）
            const customDiscountInput = document.getElementById('custom-final-discount');
            const customDiscountVal = customDiscountInput ? parseFloat(customDiscountInput.value) : NaN;
            let finalDiscountRate;

            if (customDiscountInput && customDiscountInput.value.trim() !== '' && !isNaN(customDiscountVal) && customDiscountVal > 0) {
                finalDiscountRate = customDiscountVal;
            } else {
                const calculatedDiscount = parseFloat(document.getElementById('final-discount-rate').textContent);
                finalDiscountRate = isNaN(calculatedDiscount) ? 1.0 : calculatedDiscount;
            }

            const ceil2 = val => Math.ceil(val * 100) / 100;
            const currentCalcInputs = getInputs();
            const bonusValuesFromCalc = { '一档特典': currentCalcInputs.bonus1.value, '二档特典': currentCalcInputs.bonus2.value, '三档特典': currentCalcInputs.bonus3.enabled ? currentCalcInputs.bonus3.value : 0 };

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                let avgPrice = 0;
                if (itemConfig.avgPriceId) avgPrice = parseFloat(document.getElementById(itemConfig.avgPriceId)?.textContent) || 0;
                let totalAdj = 0;

                table.querySelectorAll('tbody tr').forEach(row => {
                    const adjPriceInput = row.querySelector('.adj-price');
                    const adjPrice = adjPriceInput ? (parseFloat(adjPriceInput.value) || 0) : 0;
                    if (typeKey === 'single') {
                        const originalPrice = parseFloat(row.querySelector('input[data-type="price"]').value) || 0;
                        row.querySelector('.final-price').textContent = ceil2(originalPrice * finalDiscountRate).toFixed(2);
                    } else if (typeKey === 'bonus') {
                        const tierInput = row.querySelector('input[data-type="kind"]');
                        const tierText = tierInput ? tierInput.value : '';
                        const baseTier = tierText.split(' (')[0];
                        let originalBonusValueForThisTier = bonusValuesFromCalc[baseTier] || 0;
                        const splitCount = parseInt(row.dataset.splitCount) || 1;
                        const currentCalculatedValue = originalBonusValueForThisTier / splitCount;
                        const valueDisplayInput = row.querySelector('input[data-type="price"]');
                        if (valueDisplayInput) valueDisplayInput.value = currentCalculatedValue.toFixed(2);
                        row.querySelector('.final-price').textContent = ceil2(currentCalculatedValue + adjPrice).toFixed(2);
                        totalAdj += adjPrice;
                    } else {
                        let currentAvgPrice = avgPrice;
                        if (itemConfig.isSticker) {
                            const isSplit = row.querySelector('.sticker-status').textContent.includes('单张');
                            currentAvgPrice = isSplit ? (parseFloat(document.getElementById('final-sticker-single-price').textContent) || 0) : (parseFloat(document.getElementById('final-sticker-pair-price').textContent) || 0);
                        }
                        const avgPriceCell = row.querySelector('.avg-price');
                        if (avgPriceCell) avgPriceCell.textContent = currentAvgPrice.toFixed(2);

                        totalAdj += adjPrice;
                        row.querySelector('.final-price').textContent = ceil2(currentAvgPrice + adjPrice).toFixed(2);
                    }
                });
                const warningSpan = document.getElementById(`调价提醒-${typeKey}`);
                if (warningSpan) warningSpan.textContent = Math.abs(totalAdj) > 0.01 ? `调价总和不为0 (${totalAdj.toFixed(2)})` : '';
            });
            populateBonusTable();
            updateAllRemainingQuantities();
        }

        function updateRowPrice(typeKey, element) {
            const row = element.closest('tr');
            if (!row) return;
            let basePrice = 0;
            let finalPriceCell = row.querySelector('.final-price');
            const adjPrice = parseFloat(row.querySelector('.adj-price')?.value || 0);
            const ceil2 = val => Math.ceil(val * 100) / 100;

            if (typeKey === 'bonus') {
                basePrice = parseFloat(row.querySelector('input[data-type="price"]').value) || 0;
                finalPriceCell.textContent = ceil2(basePrice + adjPrice).toFixed(2);
            } else if (typeKey === 'single') {
                const originalPrice = parseFloat(row.querySelector('input[data-type="price"]').value) || 0;

                // 获取有效的折扣率（优先使用自定义的）
                const customDiscountInput = document.getElementById('custom-final-discount');
                const customDiscountVal = customDiscountInput ? parseFloat(customDiscountInput.value) : NaN;
                let finalDiscountRate;

                if (customDiscountInput && customDiscountInput.value.trim() !== '' && !isNaN(customDiscountVal) && customDiscountVal > 0) {
                    finalDiscountRate = customDiscountVal;
                } else {
                    const calculatedDiscount = parseFloat(document.getElementById('final-discount-rate').textContent);
                    finalDiscountRate = isNaN(calculatedDiscount) ? 1.0 : calculatedDiscount;
                }

                basePrice = originalPrice * finalDiscountRate;
                finalPriceCell.textContent = ceil2(basePrice).toFixed(2);
            } else {
                const avgPriceCell = row.querySelector('.avg-price');
                if (avgPriceCell) basePrice = parseFloat(avgPriceCell.textContent) || 0;
                finalPriceCell.textContent = ceil2(basePrice + adjPrice).toFixed(2);
            }
            let totalAdj = 0;
            document.querySelectorAll(`#data-table-${typeKey} .adj-price`).forEach(input => totalAdj += parseFloat(input.value) || 0);
            const warningSpan = document.getElementById(`调价提醒-${typeKey}`);
            if (warningSpan) warningSpan.textContent = Math.abs(totalAdj) > 0.01 ? `调价总和不为0 (${totalAdj.toFixed(2)})` : '';
        }

        function populateBonusTable() {
            const bonusTableBody = document.querySelector('#data-table-bonus tbody');
            if (!bonusTableBody) return;
            const existingBaseTiers = new Set();
            bonusTableBody.querySelectorAll('input[data-type="kind"]').forEach(i => existingBaseTiers.add(i.value.split(' (')[0]));
            const inputs = getInputs();
            const addBonusRowIfNeeded = (tierName, value) => {
                if (value > 0 && !existingBaseTiers.has(tierName)) {
                    const newIndex = bonusTableBody.rows.length;
                    const newRow = bonusTableBody.insertRow();
                    populateTableRow(newRow, 'bonus', newIndex, { tier: tierName, customKind: '', priceForDisplay: value.toFixed(2), splitCount: 1 });
                }
            };
            addBonusRowIfNeeded('一档特典', inputs.bonus1.value);
            addBonusRowIfNeeded('二档特典', inputs.bonus2.value);
            if (inputs.bonus3.enabled) addBonusRowIfNeeded('三档特典', inputs.bonus3.value);
        }

        function getDistributionFromInputs(row) {
            const entries = {};
            row.querySelectorAll('.dist-entry').forEach(entry => {
                const name = entry.querySelector('.dist-name').value.trim();
                const quantity = parseInt(entry.querySelector('.dist-quantity').value, 10) || 0;
                // The key change is here: now it only checks for quantity > 0
                if (quantity > 0) {
                    // If the name is empty, use a placeholder so it's still counted and can be identified.
                    const key = name || '（未分配）';
                    entries[key] = (entries[key] || 0) + quantity;
                }
            });
            return entries;
        }

        function calculatePageBill(typeKey) {
            const table = document.getElementById(`data-table-${typeKey}`);
            const outputDiv = document.getElementById(`page-bill-${typeKey}`);
            const bill = {};
            if (!table || !outputDiv) return;
            table.querySelectorAll('tbody tr').forEach(row => {
                let priceForBilling = parseFloat(row.querySelector('.final-price').textContent);
                const distribution = getDistributionFromInputs(row);
                for (const name in distribution) bill[name] = (bill[name] || 0) + (priceForBilling * distribution[name]);
            });
            let billText = '本页肾表:\n';
            if (Object.keys(bill).length === 0) billText += '暂无数据';
            else Object.entries(bill).sort().forEach(([name, amount]) => billText += `${name}: ${amount.toFixed(2)} 元\n`);
            outputDiv.textContent = billText;
        }

        function addNewCustomItemType() {
            dynamicItemCounter++;
            const newTypeKey = `custom_item_${dynamicItemCounter}`;
            const newItemName = prompt("请输入新商品类型的名称:", `自定义商品 ${dynamicItemCounter}`);

            if (!newItemName) {
                dynamicItemCounter--;
                return;
            }

            itemTypes[newTypeKey] = {
                id_prefix: newTypeKey,
                key: newItemName,
                defaults: { name: newItemName, price: '', chars: '0', sets: '0' },
                avgPriceId: `final-${newTypeKey}-price`,
                hasChars: true,
                hasSets: true,
                setsLabel: '配数',
                isDynamic: true,
                isSticker: false,
                isDynamicTabContent: false
            };

            if (!orderedTypesForTabs.includes(newTypeKey)) {
                const singleIdx = orderedTypesForTabs.indexOf('single');
                const bonusIdx = orderedTypesForTabs.indexOf('bonus');
                let insertAtIndex = orderedTypesForTabs.length;
                if (singleIdx !== -1) insertAtIndex = singleIdx;
                else if (bonusIdx !== -1) insertAtIndex = bonusIdx;

                orderedTypesForTabs.splice(insertAtIndex, 0, newTypeKey);
            }

            const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
            const currentData = allSaves[currentSlotName];
            const currentTablesData = currentData ? currentData.tables : {};

            generateTables(currentTablesData);
            calculateAll();
            calculateSummary();
            showItemTab(newTypeKey);
            saveData(false);
        }

        function removeDynamicItemType(typeKeyToRemove) {
            const itemConfigToRemove = itemTypes[typeKeyToRemove];
            if (!itemConfigToRemove || !itemConfigToRemove.isDynamic) {
                alert("无法删除非动态或不存在的商品类型。");
                return;
            }

            if (confirm(`确定要删除商品类型 "${itemConfigToRemove.key}" 吗？其所有配置和排表数据都将丢失。`)) {
                delete itemTypes[typeKeyToRemove];
                orderedTypesForTabs = orderedTypesForTabs.filter(key => key !== typeKeyToRemove);

                const tabButtonToRemove = document.querySelector(`.item-tab-button[data-tab="${typeKeyToRemove}"]`);
                if (tabButtonToRemove) tabButtonToRemove.remove();

                const tableContentToRemove = document.getElementById(`table-${typeKeyToRemove}`);
                if (tableContentToRemove) tableContentToRemove.remove();

                const idPrefix = typeKeyToRemove;
                const openingDisplayParent = document.getElementById('dynamic-items-opening-display');
                const finalDiscountDisplayParent = document.getElementById('dynamic-items-final-discount-display');

                let hrToRemove = openingDisplayParent.querySelector(`hr[data-prefix="${idPrefix}"]`);
                if (hrToRemove) hrToRemove.remove();

                let priceGroupToRemove = document.getElementById(`${idPrefix}-price-label`)?.parentElement;
                if (priceGroupToRemove && priceGroupToRemove.parentElement === openingDisplayParent) priceGroupToRemove.remove();

                let setsGroupToRemove = document.getElementById(`${idPrefix}-sets-label`)?.parentElement;
                if (setsGroupToRemove && setsGroupToRemove.parentElement === openingDisplayParent) setsGroupToRemove.remove();

                let finalPricePToRemove = document.getElementById(`final-${idPrefix}-name-display`)?.parentElement;
                if (finalPricePToRemove && finalPricePToRemove.parentElement === finalDiscountDisplayParent) finalPricePToRemove.remove();

                calculateAll();
                calculateSummary();
                saveData(false);

                const activeItemTabButton = document.querySelector('#item-tabs .item-tab-button.active');
                if (!activeItemTabButton && document.getElementById('tables-section').classList.contains('active')) {
                    if (orderedTypesForTabs.length > 0) {
                        const firstValidTabKey = orderedTypesForTabs.find(key => itemTypes[key] && !itemTypes[key].isDynamicTabContent);
                        const fallbackTabKey = orderedTypesForTabs.find(key => itemTypes[key]);
                        if (firstValidTabKey) {
                            showItemTab(firstValidTabKey);
                        } else if (fallbackTabKey) {
                            showItemTab(fallbackTabKey);
                        } else {
                            showTab('calculator-section');
                        }
                    } else {
                        showTab('calculator-section');
                    }
                }
            }
        }
