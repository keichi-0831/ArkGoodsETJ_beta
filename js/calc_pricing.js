/* 计算器：折扣、价格与统计 */

function calculateMainTotals(inputs) {
    let mainItemsTotal = 0;
    Object.keys(itemTypes).forEach(typeKey => {
        const itemDef = itemTypes[typeKey];
        if (!itemDef.isDynamicTabContent && inputs[typeKey]) {
            mainItemsTotal += inputs[typeKey].price * inputs[typeKey].sets;
        }
    });

    const pass1Data = inputs.pass1;
    const pass2Data = inputs.pass2;
    const passTotalVal = (pass1Data ? pass1Data.price * pass1Data.sets : 0) +
        (pass2Data ? pass2Data.price * pass2Data.sets : 0);

    return {
        mainItemsTotal,
        passTotalVal
    };
}

function calculateDiscountedPrice(totalBeforeDiscount, inputs) {
    let currentPrice = totalBeforeDiscount;

    const manjianReductionAmount = (inputs.manjian.threshold > 0 && totalBeforeDiscount >= inputs.manjian.threshold && inputs.manjian.value > 0)
        ? Math.floor(totalBeforeDiscount / inputs.manjian.threshold) * inputs.manjian.value
        : 0;

    let extraDiscountMultiplier = 1;
    inputs.extraDiscounts.forEach(d => { extraDiscountMultiplier *= d; });

    currentPrice = currentPrice * extraDiscountMultiplier;
    currentPrice = currentPrice - manjianReductionAmount;

    const totalCouponDiscount = (inputs.coupons.c300_20 * 20) + (inputs.coupons.c200_10 * 10) + inputs.coupons.extra;
    currentPrice = currentPrice - totalCouponDiscount;

    currentPrice = currentPrice * inputs.vipDiscount;
    currentPrice = currentPrice * inputs.goldDiscount;
    currentPrice = Math.max(0, currentPrice);

    return Math.ceil(currentPrice * 100) / 100;
}

function calculateTotalBonusValueForDiscount(inputs, plan) {
    let totalBonusValueForDiscount = 0;

    if (inputs.bonus1.manual_count !== '' && inputs.bonus1.manual_count !== null) {
        totalBonusValueForDiscount += parseFloat(inputs.bonus1.manual_count) * inputs.bonus1.value;
    } else {
        totalBonusValueForDiscount += (plan?.bonusCounts?.[1] || 0) * inputs.bonus1.value;
    }

    if (inputs.bonus2.manual_count !== '' && inputs.bonus2.manual_count !== null) {
        totalBonusValueForDiscount += parseFloat(inputs.bonus2.manual_count) * inputs.bonus2.value;
    } else {
        totalBonusValueForDiscount += (plan?.bonusCounts?.[2] || 0) * inputs.bonus2.value;
    }

    if (inputs.bonus3.enabled && inputs.bonus3.manual_count !== '' && inputs.bonus3.manual_count !== null) {
        totalBonusValueForDiscount += parseFloat(inputs.bonus3.manual_count) * inputs.bonus3.value;
    } else if (inputs.bonus3.enabled) {
        totalBonusValueForDiscount += (plan?.bonusCounts?.[3] || 0) * inputs.bonus3.value;
    }

    return totalBonusValueForDiscount;
}

function getEffectiveFinalDiscountRate(calculatedFinalDiscountRate) {
    const customDiscountInput = document.getElementById('custom-final-discount');
    const customDiscountVal = customDiscountInput ? parseFloat(customDiscountInput.value) : NaN;

    const useCustom = customDiscountInput &&
        customDiscountInput.value.trim() !== '' &&
        !isNaN(customDiscountVal) &&
        customDiscountVal > 0;

    return useCustom ? customDiscountVal : calculatedFinalDiscountRate;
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
        if (!finalPriceField) return;

        if (itemConfig.isSticker) {
            const stickerSingleAvg = (itemData.price / 16) * finalDiscountRate;
            const stickerPairAvg = (itemData.price / 8) * finalDiscountRate;
            document.getElementById('final-sticker-single-price').textContent = ceil2(stickerSingleAvg).toFixed(2);
            finalPriceField.textContent = ceil2(stickerPairAvg).toFixed(2);
        } else {
            const avgPrice = itemData.chars > 0
                ? (itemData.price / itemData.chars) * finalDiscountRate
                : 0;
            finalPriceField.textContent = ceil2(avgPrice).toFixed(2);
        }
    });
}
