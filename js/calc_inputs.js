/* 计算器：输入读取与商品汇总 */

function getInputs() {
    const getNum = id => parseFloat(document.getElementById(id).value) || 0;
    const getVal = id => document.getElementById(id).value;
    const getDiscount = id => parseFloat(document.getElementById(id).value) || 1;

    const extraDiscounts = Array.from(document.querySelectorAll('.extra-discount-input'))
        .map(input => parseFloat(input.value) || 1);
    const extraCoupons = Array.from(document.querySelectorAll('.extra-coupon-input'))
        .map(input => parseFloat(input.value) || 0);

    const inputs = {
        bonus1: { value: getNum('bonus1-value'), manual_count: getVal('bonus1-count-manual') },
        bonus2: {
            threshold: getNum('bonus2-threshold'),
            value: getNum('bonus2-value'),
            manual_count: getVal('bonus2-count-manual')
        },
        bonus3: {
            enabled: document.getElementById('enable-bonus3').checked,
            threshold: getNum('bonus3-threshold'),
            value: getNum('bonus3-value'),
            manual_count: getVal('bonus3-count-manual')
        },
        manjian: { threshold: getNum('manjian-threshold'), value: getNum('manjian-value') },
        vipDiscount: getDiscount('vip-discount'),
        goldDiscount: getDiscount('gold-discount'),
        extraDiscounts,
        coupons: {
            c300_20: getNum('coupon-300-20'),
            c200_10: getNum('coupon-200-10'),
            extra: extraCoupons.reduce((a, b) => a + b, 0)
        },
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

function collectAllItemsForOrderPlan(inputs) {
    const allItems = [];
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

    return allItems;
}
