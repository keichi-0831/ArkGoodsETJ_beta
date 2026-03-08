/* 自动补全 */

let allCharacterNames = new Set();
let allMemberNames = new Set();
let allKindNames = new Set();

        function updateNameCaches() {
            allCharacterNames.clear();
            allMemberNames.clear();
            allKindNames.clear();

            // 扫描所有角色名输入框
            document.querySelectorAll('input[placeholder="角色名..."]').forEach(input => {
                if (input.value.trim()) {
                    allCharacterNames.add(input.value.trim());
                }
            });

            // 扫描所有团员名输入框
            document.querySelectorAll('input.dist-name').forEach(input => {
                if (input.value.trim()) {
                    allMemberNames.add(input.value.trim());
                }
            });

            // 扫描所有种类输入框（单领表格中的）
            document.querySelectorAll('#data-table-single input[data-type="kind"]').forEach(input => {
                if (input.value.trim()) {
                    allKindNames.add(input.value.trim());
                }
            });
        }

        function setupAutocomplete() {
            const suggestionBox = document.getElementById('autocomplete-suggestions');
            let activeSuggestionInput = null;
            let activeSuggestionIndex = -1;

            // 新增：一个专门用来重新定位补全框的函数
            function repositionSuggestionBox() {
                if (!activeSuggestionInput) return; // 如果没有激活的输入框，则什么都不做
                const rect = activeSuggestionInput.getBoundingClientRect();
                suggestionBox.style.left = `${rect.left}px`;
                suggestionBox.style.top = `${rect.bottom}px`;
                suggestionBox.style.width = `${rect.width}px`;
            }

            function showSuggestions(inputElement, nameSet, filter = '') {
                const suggestions = [...nameSet].filter(name => name.toLowerCase().includes(filter.toLowerCase()));

                if (suggestions.length === 0) {
                    hideSuggestions();
                    return;
                }

                suggestionBox.innerHTML = '';
                suggestions.forEach(name => {
                    const item = document.createElement('div');
                    item.className = 'suggestion-item';
                    item.textContent = name;
                    item.addEventListener('mousedown', (e) => {
                        e.preventDefault();
                        inputElement.value = name;
                        hideSuggestions();
                        inputElement.dispatchEvent(new Event('input', { bubbles: true }));
                    });
                    suggestionBox.appendChild(item);
                });

                repositionSuggestionBox(); // 使用新的定位函数来设置位置
                suggestionBox.style.display = 'block';
                activeSuggestionIndex = -1;
            }

            function hideSuggestions() {
                suggestionBox.style.display = 'none';
                activeSuggestionInput = null;
            }

            function handleKeyDown(e) {
                if (!activeSuggestionInput || suggestionBox.style.display === 'none') return;

                const items = suggestionBox.querySelectorAll('.suggestion-item');
                if (items.length === 0) return;

                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    activeSuggestionIndex = (activeSuggestionIndex + 1) % items.length;
                    updateActiveSuggestion(items);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    activeSuggestionIndex = (activeSuggestionIndex - 1 + items.length) % items.length;
                    updateActiveSuggestion(items);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (activeSuggestionIndex > -1) {
                        items[activeSuggestionIndex].dispatchEvent(new MouseEvent('mousedown'));
                    }
                    hideSuggestions();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    hideSuggestions();
                }
            }

            function updateActiveSuggestion(items) {
                items.forEach(item => item.classList.remove('active'));
                if (activeSuggestionIndex > -1) {
                    items[activeSuggestionIndex].classList.add('active');
                    items[activeSuggestionIndex].scrollIntoView({ block: 'nearest' });
                }
            }

            document.addEventListener('focusin', (e) => {
                const target = e.target;
                let nameSet = null;

                if (target.matches('input[placeholder="角色名..."]')) {
                    nameSet = allCharacterNames;
                } else if (target.matches('input.dist-name')) {
                    nameSet = allMemberNames;
                } else if (target.matches('#data-table-single input[data-type="kind"]')) { // 新增：单领表格的种类输入框
                    nameSet = allKindNames;
                }

                if (nameSet) {
                    activeSuggestionInput = target;
                    updateNameCaches();
                    showSuggestions(target, nameSet, target.value);
                }
            });


            document.addEventListener('input', (e) => {
                if (e.target === activeSuggestionInput) {
                    let nameSet = null;
                    if (e.target.matches('input[placeholder="角色名..."]')) {
                        nameSet = allCharacterNames;
                    } else if (e.target.matches('input.dist-name')) {
                        nameSet = allMemberNames;
                    } else if (e.target.matches('#data-table-single input[data-type="kind"]')) { // 新增：单领表格的种类输入框
                        nameSet = allKindNames;
                    }
                    if (nameSet) {
                        showSuggestions(e.target, nameSet, e.target.value);
                    }
                }
            });


            document.addEventListener('click', (e) => {
                if (e.target !== activeSuggestionInput && !suggestionBox.contains(e.target)) {
                    hideSuggestions();
                }
            });

            document.addEventListener('blur', (e) => {
                if (e.target.matches('input[placeholder="角色名..."]') ||
                    e.target.matches('input.dist-name') ||
                    e.target.matches('#data-table-single input[data-type="kind"]')) { // 新增：单领表格的种类输入框
                    updateNameCaches();
                }
            }, true);


            document.addEventListener('keydown', handleKeyDown);

            // 监听滚动和窗口大小变化事件
            const updatePositionOnScrollOrResize = () => {
                if (suggestionBox.style.display === 'block') {
                    repositionSuggestionBox();
                }
            };
            window.addEventListener('scroll', updatePositionOnScrollOrResize, true);
            window.addEventListener('resize', updatePositionOnScrollOrResize);
        }
