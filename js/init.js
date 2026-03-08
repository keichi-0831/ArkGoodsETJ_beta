/* 页面初始化 */

document.addEventListener('DOMContentLoaded', () => {
            document.getElementById('main-title').textContent = `开谷集成一体机 💖`;
            document.getElementById('version-info').textContent = `v1.2`;

            currentSlotName = localStorage.getItem(ACTIVE_SLOT_KEY) || DEFAULT_SLOT_NAME;
            document.getElementById('current-slot-display').textContent = `当前存档: ${currentSlotName}`;

            updateLastAutoSaveTimeDisplay();

            loadData();
            loadQrCodes();
            showTab('calculator-section');
            if (document.getElementById('tables-section').classList.contains('active') && orderedTypesForTabs.length > 0) {
                const firstValidTab = orderedTypesForTabs.find(key => itemTypes[key]);
                if (firstValidTab) showItemTab(firstValidTab);
            }

            setInterval(() => {
                saveData(true);
            }, 1000); // Auto-save every 1 second

            window.addEventListener('beforeunload', () => saveData(true, false)); // Auto-save on refresh/close, no feedback

            // Tooltip functionality
            const tooltipTriggers = document.querySelectorAll('.tooltip-trigger');
            let activeTooltip = null;

            tooltipTriggers.forEach(trigger => {
                trigger.addEventListener('click', (event) => {
                    event.stopPropagation();
                    const tooltipId = trigger.dataset.tooltipTarget;
                    const tooltip = document.getElementById(tooltipId);

                    if (activeTooltip && activeTooltip !== tooltip) {
                        activeTooltip.style.display = 'none';
                    }

                    if (tooltip) {
                        if (tooltip.style.display === 'block') {
                            tooltip.style.display = 'none';
                            activeTooltip = null;
                        } else {
                            tooltip.style.display = 'block';
                            const triggerRect = trigger.getBoundingClientRect();
                            const containerRect = document.querySelector('.container').getBoundingClientRect();

                            let top = triggerRect.bottom + window.scrollY + 5;
                            let left = triggerRect.left + window.scrollX;

                            tooltip.style.top = top + 'px';
                            tooltip.style.left = left + 'px';

                            const tooltipRect = tooltip.getBoundingClientRect();
                            if (tooltipRect.right > window.innerWidth - 10) {
                                left = window.innerWidth - tooltipRect.width - 10 - window.scrollX;
                            }
                            if (left < 10) {
                                left = 10;
                            }
                            tooltip.style.left = left + 'px';

                            if (tooltipRect.bottom > window.innerHeight - 10 && triggerRect.top > tooltipRect.height + 5) {
                                top = triggerRect.top + window.scrollY - tooltipRect.height - 5;
                                tooltip.style.top = top + 'px';
                            }

                            activeTooltip = tooltip;
                        }
                    }
                });
            });

            document.addEventListener('click', (event) => {
                if (activeTooltip) {
                    const triggerForActiveTooltip = document.querySelector(`.tooltip-trigger[data-tooltip-target="${activeTooltip.id}"]`);
                    if (!activeTooltip.contains(event.target) && (!triggerForActiveTooltip || !triggerForActiveTooltip.contains(event.target))) {
                        activeTooltip.style.display = 'none';
                        activeTooltip = null;
                    }
                }
            });

            const finalDiscountTooltip = document.getElementById('final-discount-tooltip');
            if (finalDiscountTooltip) {
                finalDiscountTooltip.innerHTML = `
            <p style="margin-top:0;"><strong>“最终折扣”是怎么算出来的？</strong></p>
            <p>简单来说，它是根据您实际支付的总金额（扣除特典价值后）与商品原价总额的比率。</p>
            <p>计算顺序大致如下：</p>
            <ol>
                <li>算出所有商品的原价总和 (这是“折前总额”)。</li>
                <li>依次应用您填写的各种折扣：
                    <ul>
                        <li>“备用折扣”(例如0.98)</li>
                        <li>“每满X减Y”(平台券)</li>
                        <li>“优惠券”(如满300-20)</li>
                        <li>“88VIP折扣”</li>
                        <li>“购物金折扣”</li>
                    </ul>
                </li>
                <li>得到一个初步的商品实付款。</li>
                <li>加上预估的“总邮费”。</li>
                <li>减去您获得的“特典总价值”。</li>
                <li>这就是最终页面上显示的“折后总额”。</li>
                <li>用这个“折后总额”除以第1步的“折前总额”，就得到“最终折扣率”。</li>
            </ol>
            <p><em>各个商品的“均价”就是用这个折扣率乘以它们的原价（或每份原价）得到的。</em></p>
        `;
            }

            const orderPlanTooltip = document.getElementById('order-plan-tooltip');
            if (orderPlanTooltip) {
                orderPlanTooltip.innerHTML = `
            <p style="margin-top:0;"><strong>“下单方案”是根据什么规划的？</strong></p>
            <p>这个方案的目标是帮您规划如何组合订单，以便在买到所有想要的东西的前提下：</p>
            <ul>
                <li>尽可能多地拿到各档位特典。</li>
                <li>尽可能少付邮费，或者让邮费花得值（比如付了邮费但拿到了价值更高的特典）。</li>
            </ul>
            <p>它会考虑：</p>
            <ul>
                <li>您购买的所有商品和它们的价格。</li>
                <li>包邮门槛和邮费金额。</li>
                <li>各档特典的获取条件（满多少钱）和价值。</li>
            </ul>
            <p>计算机会尝试把商品分成不同数量的订单（比如1单、2单、3单等），并为每种分法计算能获得的“净收益”（特典总价值 - 邮费总额），然后推荐净收益最高的那种方案。</p>
            <p><em>请注意：这只是一个基于当前设置的算法建议，实际情况可能更复杂（如店铺限购、特定商品组合优惠等）。最终还请您根据实际情况核对和调整！</em></p>
        `;
            }
            setupAutocomplete();
            if (typeof initSupabaseAuth === 'function') {
                initSupabaseAuth();
            }
            // 新增：处理肾码图片点击显示/隐藏删除按钮的逻辑
            document.addEventListener('click', (e) => {
                const clickedWrapper = e.target.closest('.qr-image-wrapper');

                // 1. 隐藏所有当前正显示着删除按钮的图片
                document.querySelectorAll('.qr-image-wrapper.show-delete').forEach(activeWrapper => {
                    if (activeWrapper !== clickedWrapper) {
                        activeWrapper.classList.remove('show-delete');
                    }
                });

                // 2. 如果点击的是一个图片包装器（但不是删除按钮本身），则切换它的显示状态
                if (clickedWrapper && !e.target.classList.contains('qr-delete-button')) {
                    clickedWrapper.classList.toggle('show-delete');
                }
            });

        });
