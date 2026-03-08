/* 存档与数据持久化 */

        function updateLastAutoSaveTimeDisplay() {
            const displayElement = document.getElementById('last-auto-save-time');
            const savedTimestampStr = localStorage.getItem(LAST_AUTO_SAVE_TIME_KEY_PREFIX + currentSlotName);

            if (savedTimestampStr) {
                lastAutoSaveTimestamp = new Date(savedTimestampStr);
            } else {
                lastAutoSaveTimestamp = null;
            }

            if (displayElement && lastAutoSaveTimestamp) {
                const timeString = lastAutoSaveTimestamp.toLocaleString('zh-CN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                }).replace(/\//g, '-');
                displayElement.textContent = `上次自动保存时间: ${timeString}`;
            } else if (displayElement) {
                displayElement.textContent = '上次自动保存时间: 尚未自动保存';
            }
        }

        function saveData(isAutoSave = false, showFeedback = true) {
            const data = {
                calculator: {},
                tables: {},
                itemConfigs: {},
                dynamicTypeKeys: [],
                orderedTypesForTabs: [...orderedTypesForTabs],
                dynamicItemCounter: dynamicItemCounter,
                qrCodes: [],
                summaryPaidStatusMap: {},
                createdAt: null,
                updatedAt: null
            };

            data.summaryPaidStatusMap = { ...(summaryPaidStatusMap || {}) };

            data.calculator.extraDiscountValues = [];
            data.calculator.extraCouponValues = [];
            const calcInputs = document.querySelectorAll('#calculator-section input');
            calcInputs.forEach(input => {
                if (input.id) {
                    data.calculator[input.id] = (input.type === 'checkbox') ? input.checked : input.value;
                } else if (input.classList.contains('extra-discount-input')) {
                    data.calculator.extraDiscountValues.push(input.value);
                } else if (input.classList.contains('extra-coupon-input')) {
                    data.calculator.extraCouponValues.push(input.value);
                }
            });

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                if (!itemConfig) return;

                if (!itemConfig.isDynamicTabContent) {
                    const defaultsToSave = itemConfig.defaults || {};
                    data.itemConfigs[typeKey] = {
                        name: defaultsToSave.name || itemConfig.key,
                        price: defaultsToSave.price || '',
                        chars: defaultsToSave.chars || '',
                        sets: defaultsToSave.sets || '',
                        isSticker: itemConfig.isSticker || false,
                        hasChars: itemConfig.hasChars === undefined ? true : itemConfig.hasChars,
                        hasSets: itemConfig.hasSets === undefined ? true : itemConfig.hasSets,
                        setsLabel: itemConfig.setsLabel || (itemConfig.hasSets ? (itemConfig.isSticker ? '包数' : (itemConfig.id_prefix.includes('pass') ? '盒数' : '配数')) : '')
                    };
                }
                if (itemConfig.isDynamic) {
                    data.dynamicTypeKeys.push(typeKey);
                }
            });

            Object.keys(itemTypes).forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                if (!itemConfig) return;

                const dataTableKey = itemConfig.key;
                data.tables[dataTableKey] = [];
                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                table.querySelectorAll('tbody tr').forEach(row => {
                    const rowData = { distribution: [] };
                    let mainIdentifierFilled = false;
                    let distributionHasContent = false;

                    const charNameInput = row.querySelector('input[placeholder="角色名..."]');
                    if (charNameInput && charNameInput.value.trim() !== '') {
                        rowData.charName = charNameInput.value.trim();
                        mainIdentifierFilled = true;
                    }
                    const kindInput = row.querySelector('input[data-type="kind"]');
                    if (kindInput && kindInput.value.trim() !== '') {
                        if (typeKey === 'bonus') rowData.tier = kindInput.value.trim();
                        else rowData.kind = kindInput.value.trim();
                        mainIdentifierFilled = true;
                    }
                    const customKindInput = row.querySelector('.custom-kind');
                    if (customKindInput && customKindInput.value.trim() !== '') {
                        rowData.customKind = customKindInput.value.trim();
                        mainIdentifierFilled = true;
                    }
                    const priceInputForSingle = row.querySelector('input[data-type="price"]');
                    if (priceInputForSingle && typeKey === 'single' && priceInputForSingle.value.trim() !== '') {
                        rowData.price = priceInputForSingle.value.trim();
                        mainIdentifierFilled = true;
                    }

                    const adjPriceInput = row.querySelector('.adj-price');
                    if (adjPriceInput) rowData.adjPrice = adjPriceInput.value;

                    const statusCell = row.querySelector('.sticker-status');
                    if (statusCell) rowData.status = statusCell.textContent;
                    rowData.splitCount = row.dataset.splitCount || 1;

                    const distEntriesOnPage = row.querySelectorAll('.dist-entry');
                    distEntriesOnPage.forEach(entry => {
                        const name = entry.querySelector('.dist-name').value;
                        const quantity = entry.querySelector('.dist-quantity').value;
                        if (name.trim() !== '' || quantity.trim() !== '') {
                            rowData.distribution.push({ name, quantity });
                            if (name.trim() !== '' || (quantity.trim() !== '' && parseInt(quantity) !== 0)) {
                                distributionHasContent = true;
                            }
                        } else if (distEntriesOnPage.length === 1 && name.trim() === '' && quantity.trim() === '') {
                            rowData.distribution.push({ name: '', quantity: '' });
                        }
                    });

                    if (itemConfig && !itemConfig.isDynamicTabContent && itemConfig.hasChars && !itemConfig.isDynamic) {
                        data.tables[dataTableKey].push(rowData);
                    }
                    else if (mainIdentifierFilled || distributionHasContent || (rowData.adjPrice && parseFloat(rowData.adjPrice) !== 0)) {
                        data.tables[dataTableKey].push(rowData);
                    }
                    else if (typeKey === 'bonus' && rowData.tier &&
                        (rowData.tier.includes('一档') || rowData.tier.includes('二档') || rowData.tier.includes('三档')) &&
                        !mainIdentifierFilled && !distributionHasContent && (!rowData.adjPrice || parseFloat(rowData.adjPrice) === 0)) {
                        data.tables[dataTableKey].push(rowData);
                    }
                });
            });

            // Save QR Codes
            const qrImages = document.querySelectorAll('#qr-image-preview-container img');
            qrImages.forEach(img => {
                if (img.src) {
                    data.qrCodes.push(img.src);
                }
            });

            const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
            const existingSlotData = allSaves[currentSlotName] || null;
            data.createdAt = (existingSlotData && existingSlotData.createdAt) ? existingSlotData.createdAt : (new Date().toISOString());
            data.updatedAt = new Date().toISOString();
            allSaves[currentSlotName] = data;
            localStorage.setItem(SAVE_MANIFEST_KEY, JSON.stringify(allSaves));

            if (isAutoSave) {
                lastAutoSaveTimestamp = new Date();
                localStorage.setItem(LAST_AUTO_SAVE_TIME_KEY_PREFIX + currentSlotName, lastAutoSaveTimestamp.toISOString());
                updateLastAutoSaveTimeDisplay();
            }
        }

        function archiveData() {
            const defaultName = getFormattedDateTime();
            const newSlotName = prompt(`请输入档案名称（用于在读取时识别）`, defaultName);

            if (newSlotName && newSlotName.trim() !== '') {
                currentSlotName = newSlotName.trim();
                localStorage.setItem(ACTIVE_SLOT_KEY, currentSlotName);
                document.getElementById('current-slot-display').textContent = `当前存档: ${currentSlotName}`;

                saveData(false); // Save the current state to this new slot name

                const archiveBtn = document.getElementById('archive-button');
                archiveBtn.textContent = '✅ 存储成功!';
                setTimeout(() => { archiveBtn.textContent = '💾 存储档案'; }, 2000);
            }
        }

        function loadData(importedData = null) {
            let dataToLoad = null;

            if (importedData) {
                dataToLoad = importedData;
            } else {
                const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
                dataToLoad = allSaves[currentSlotName];
            }

            // 如果没有数据可加载 (比如重置或新存档)，则彻底恢复到初始状态
            if (!dataToLoad) {
                itemTypes = JSON.parse(JSON.stringify(initialItemTypes));
            }

            clearDynamicItemTypesAndUI();
            dynamicItemCounter = 0;

            if (dataToLoad) {
                dynamicItemCounter = dataToLoad.dynamicItemCounter || 0;
                summaryPaidStatusMap = { ...(dataToLoad.summaryPaidStatusMap || {}) };

                if (dataToLoad.orderedTypesForTabs) {
                    orderedTypesForTabs = [...dataToLoad.orderedTypesForTabs];
                } else {
                    orderedTypesForTabs = ['postcard', 'resume', 'pass1', 'pass2', 'sticker', 'single', 'bonus'];
                }

                if (dataToLoad.itemConfigs) {
                    Object.keys(dataToLoad.itemConfigs).forEach(typeKey => {
                        const config = dataToLoad.itemConfigs[typeKey];
                        if (itemTypes[typeKey] && !itemTypes[typeKey].isDynamic) {
                            itemTypes[typeKey].key = config.name;
                            itemTypes[typeKey].defaults = { name: config.name, price: config.price, chars: config.chars, sets: config.sets };
                            if (config.isSticker !== undefined) itemTypes[typeKey].isSticker = config.isSticker;
                            if (config.hasChars !== undefined) itemTypes[typeKey].hasChars = config.hasChars;
                            if (config.hasSets !== undefined) itemTypes[typeKey].hasSets = config.hasSets;
                            if (config.setsLabel !== undefined) itemTypes[typeKey].setsLabel = config.setsLabel;

                        } else if (dataToLoad.dynamicTypeKeys && dataToLoad.dynamicTypeKeys.includes(typeKey)) {
                            itemTypes[typeKey] = {
                                id_prefix: typeKey,
                                key: config.name,
                                defaults: { name: config.name, price: config.price, chars: config.chars, sets: config.sets },
                                avgPriceId: `final-${typeKey}-price`,
                                hasChars: config.hasChars !== undefined ? config.hasChars : true,
                                hasSets: config.hasSets !== undefined ? config.hasSets : true,
                                setsLabel: config.setsLabel || (config.hasSets ? '配数' : ''),
                                isSticker: config.isSticker || false,
                                isDynamic: true,
                                isDynamicTabContent: false
                            };
                        }
                    });
                }

            } else {
                orderedTypesForTabs = ['postcard', 'resume', 'pass1', 'pass2', 'sticker', 'single', 'bonus'];
                summaryPaidStatusMap = {};
            }

            orderedTypesForTabs = orderedTypesForTabs.filter(typeKey => itemTypes[typeKey]);

            const staticTypes = ['postcard', 'resume', 'pass1', 'pass2', 'sticker', 'single', 'bonus'];
            staticTypes.forEach(st => {
                if (itemTypes[st] && !orderedTypesForTabs.includes(st)) {
                    const singleIndex = orderedTypesForTabs.indexOf('single');
                    if (singleIndex !== -1) {
                        orderedTypesForTabs.splice(singleIndex, 0, st);
                    } else {
                        orderedTypesForTabs.push(st);
                    }
                }
            });
            orderedTypesForTabs = [...new Set(orderedTypesForTabs)];

            generateTables(dataToLoad ? dataToLoad.tables : null);

            if (dataToLoad && dataToLoad.calculator) {
                document.querySelectorAll('#calculator-section input:not(.extra-discount-input):not(.extra-coupon-input)').forEach(input => {
                    if (input.id && dataToLoad.calculator[input.id] !== undefined) {
                        input.type === 'checkbox' ? input.checked = dataToLoad.calculator[input.id] : input.value = dataToLoad.calculator[input.id];
                    } else if (input.type !== 'checkbox') {
                        input.value = input.defaultValue || '';
                    } else {
                        input.checked = input.defaultChecked || false;
                    }
                });

                if (document.getElementById('enable-bonus3').checked) {
                    document.getElementById('bonus3-section').style.display = 'block';
                    document.getElementById('bonus3-manual-section').style.display = 'block';
                } else {
                    document.getElementById('bonus3-section').style.display = 'none';
                    document.getElementById('bonus3-manual-section').style.display = 'none';
                }

                const extraDiscountsContainer = document.getElementById('extra-discounts');
                extraDiscountsContainer.innerHTML = '';
                if (dataToLoad.calculator.extraDiscountValues && Array.isArray(dataToLoad.calculator.extraDiscountValues)) {
                    dataToLoad.calculator.extraDiscountValues.forEach(value => {
                        addExtraDiscount(false);
                        const allExtraDiscountInputs = extraDiscountsContainer.querySelectorAll('.extra-discount-input');
                        const newDiscountInput = allExtraDiscountInputs[allExtraDiscountInputs.length - 1];
                        if (newDiscountInput) newDiscountInput.value = value;
                    });
                }

                const extraCouponsContainer = document.getElementById('extra-coupons');
                extraCouponsContainer.innerHTML = '';
                if (dataToLoad.calculator.extraCouponValues && Array.isArray(dataToLoad.calculator.extraCouponValues)) {
                    dataToLoad.calculator.extraCouponValues.forEach(value => {
                        addExtraCoupon(false);
                        const allExtraCouponInputs = extraCouponsContainer.querySelectorAll('.extra-coupon-input');
                        const newCouponInput = allExtraCouponInputs[allExtraCouponInputs.length - 1];
                        if (newCouponInput) newCouponInput.value = value;
                    });
                }
            } else {
                // 如果没有数据加载，清空所有输入框
                document.querySelectorAll('#calculator-section input').forEach(input => {
                    if (input.type === 'checkbox') {
                        input.checked = false;
                    } else if (input.type === 'number' || input.type === 'text') {
                        input.value = '';
                    }
                });
                document.getElementById('extra-discounts').innerHTML = '';
                document.getElementById('extra-coupons').innerHTML = '';
                toggleBonus3();
            }

            calculateAll();
            calculateSummary();

            if (importedData || !dataToLoad) {
                saveData(true);
            }

            updateNameCaches();
        }

        function clearDynamicItemTypesAndUI() {
            Object.keys(itemTypes).forEach(typeKey => {
                if (itemTypes[typeKey] && itemTypes[typeKey].isDynamic) {
                    delete itemTypes[typeKey];
                }
            });
            orderedTypesForTabs = orderedTypesForTabs.filter(typeKey => itemTypes[typeKey] && !itemTypes[typeKey].isDynamic);

            document.getElementById('dynamic-items-opening-display').innerHTML = '';
            document.getElementById('dynamic-items-final-discount-display').innerHTML = '';
        }

        function resetCurrentSlotData() {
            if (confirm(`确定要重置当前存档【${currentSlotName}】的所有数据吗？此操作不可逆！`)) {
                const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');

                if (allSaves[currentSlotName]) {
                    delete allSaves[currentSlotName];
                    localStorage.setItem(SAVE_MANIFEST_KEY, JSON.stringify(allSaves));
                }

                localStorage.removeItem(LAST_AUTO_SAVE_TIME_KEY_PREFIX + currentSlotName);

                // 不再刷新页面，而是直接调用loadData(null)来重置应用状态
                loadData(null);

                updateLastAutoSaveTimeDisplay(); // 更新显示的时间

                alert('当前存档数据已重置！');
            }
        }

        function showLoadModal() {
            const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
            const listContainer = document.getElementById('load-modal-list');
            listContainer.innerHTML = '';

            let slotNames = Object.keys(allSaves);

            // Ensure default slot is always an option, even if it has no data saved yet.
            if (!slotNames.includes(DEFAULT_SLOT_NAME)) {
                slotNames.push(DEFAULT_SLOT_NAME);
            }

            if (slotNames.length === 0) { // Should not happen due to the logic above, but for safety.
                listContainer.innerHTML = '<p style="text-align: center; color: var(--light-text-color);">没有找到任何档案。</p>';
            } else {
                const table = document.createElement('table');
                table.style.width = '100%';
                table.innerHTML = `<thead><tr><th style="text-align:left; padding: 4px;">档案名</th><th style="text-align:right; padding: 4px;">操作</th></tr></thead>`;
                const tbody = document.createElement('tbody');

                slotNames.sort((a, b) => {
                    if (a === DEFAULT_SLOT_NAME) return -1;
                    if (b === DEFAULT_SLOT_NAME) return 1;
                    return a.localeCompare(b);
                }).forEach(slotName => {
                    const tr = document.createElement('tr');
                    let displayName = slotName;
                    if (slotName === currentSlotName) {
                        displayName = `<strong>${slotName} (当前)</strong>`;
                        tr.style.backgroundColor = 'rgba(168, 208, 230, 0.2)';
                    }

                    tr.innerHTML = `
                <td style="padding: 8px 4px; vertical-align: middle;">${displayName}</td>
                <td style="text-align: right; padding: 8px 4px; white-space: nowrap;">
                    <button onclick="loadSlot('${slotName}')" style="margin-right: 5px; padding: 5px 10px; font-size: 0.9em;">读取</button>
                    ${slotName !== DEFAULT_SLOT_NAME ? `<button onclick="deleteSlot('${slotName}')" class="remove-btn-text" style="color:var(--accent-color); font-size:1.2em; vertical-align:middle; padding: 5px;">×</button>` : ''}
                </td>
            `;
                    tbody.appendChild(tr);
                });
                table.appendChild(tbody);
                listContainer.appendChild(table);
            }

            document.getElementById('load-modal').style.display = 'block';
        }

        function hideLoadModal() { document.getElementById('load-modal').style.display = 'none'; }

        function loadSlot(slotName) {
            if (slotName === currentSlotName) {
                hideLoadModal();
                return;
            }

            // Explicitly save the current data before switching.
            saveData(true, false); // The 'true' marks it as an auto-save, updating the timestamp. 'false' hides user feedback.

            if (confirm(`当前存档【${currentSlotName}】已自动保存。确定要切换并读取档案【${slotName}】吗？`)) {
                localStorage.setItem(ACTIVE_SLOT_KEY, slotName);
                location.reload();
            }
        }

        function deleteSlot(slotName) {
            if (slotName === DEFAULT_SLOT_NAME) {
                alert("不能删除默认档案。");
                return;
            }
            if (confirm(`确定要永久删除档案 "${slotName}" 吗？此操作无法撤销。`)) {
                const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
                delete allSaves[slotName];
                localStorage.setItem(SAVE_MANIFEST_KEY, JSON.stringify(allSaves));

                if (currentSlotName === slotName) {
                    localStorage.setItem(ACTIVE_SLOT_KEY, DEFAULT_SLOT_NAME);
                    location.reload();
                } else {
                    showLoadModal();
                }
            }
        }

        function getFormattedDateTime() {
            const now = new Date();
            const month = (now.getMonth() + 1).toString().padStart(2, '0');
            const day = now.getDate().toString().padStart(2, '0');
            const hours = now.getHours().toString().padStart(2, '0');
            const minutes = now.getMinutes().toString().padStart(2, '0');
            return `${month}${day}${hours}${minutes}`;
        }

        function exportAllDataAsJson() {
            const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
            const dataToExport = allSaves[currentSlotName];
            if (!dataToExport) {
                alert("当前存档没有数据可导出。请先进行一些操作。");
                return;
            }

            const jsonDataString = JSON.stringify(dataToExport, null, 2);
            const blob = new Blob([jsonDataString], { type: "application/json;charset=utf-8" });
            const fileName = `KeichiETJ-${currentSlotName}-${getFormattedDateTime()}.json`;

            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
            hideDataSyncModal();
        }

        function handleJsonFileImport(event) {
            const file = event.target.files[0];
            const importInput = document.getElementById('json-import-file');

            if (!file) {
                if (importInput) importInput.value = '';
                hideDataSyncModal();
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importedJson = JSON.parse(e.target.result);
                    if (confirm(`导入数据将会覆盖当前存档【${currentSlotName}】的内容，确定吗？`)) {
                        loadData(importedJson);
                        alert('数据导入成功！');
                        if (document.getElementById('tables-section').classList.contains('active') && orderedTypesForTabs.length > 0) {
                            const firstValidTab = orderedTypesForTabs.find(key => itemTypes[key]);
                            if (firstValidTab) showItemTab(firstValidTab);
                        } else if (!document.querySelector('.tab-button.active')) {
                            showTab('calculator-section');
                        }
                    }
                } catch (error) {
                    console.error("导入JSON文件失败:", error);
                    alert("导入JSON文件失败。文件格式可能不正确或数据与当前版本不兼容。\n错误详情: " + error.message);
                } finally {
                    if (importInput) importInput.value = '';
                    hideDataSyncModal();
                }
            };
            reader.onerror = () => {
                alert("读取文件时发生错误。");
                if (importInput) importInput.value = '';
                hideDataSyncModal();
            };
            reader.readAsText(file);
        }
