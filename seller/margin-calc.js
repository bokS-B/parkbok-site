// 오픈마켓 셀러 마진율·정산액·손익분기 계산 엔진 (브라우저 + Node 단위 테스트 공용).
// 모든 계산은 브라우저 안에서 즉시 수행되며 입력한 원가·마진 정보는 외부로 전송되지 않는다.
(function(){
  'use strict';

  // 부가세 포함 실효 수수료율 예시 (카테고리·매출 구간에 따라 달라지므로 화면에서 바로 수정 가능)
  var MARKET_PRESETS = {
    smartstore: { label: '네이버 스마트스토어 (일반 연동 예시 5.63%)', feeRate: 5.63, shippingFeeRate: 3.63 },
    smartstore_link_free: { label: '스마트스토어 (직접 유입·결제수수료만 3.63%)', feeRate: 3.63, shippingFeeRate: 3.63 },
    coupang: { label: '쿠팡 마켓플레이스 (카테고리 10.8%·VAT포함 11.88%)', feeRate: 11.88, shippingFeeRate: 3.3 },
    st11: { label: '11번가 (일반 예시 13.2%·VAT포함)', feeRate: 13.2, shippingFeeRate: 3.3 },
    gmarket: { label: 'G마켓·옥션 (일반 예시 13.2%·VAT포함)', feeRate: 13.2, shippingFeeRate: 3.3 },
    custom: { label: '수수료율 직접 입력', feeRate: 8.0, shippingFeeRate: 3.3 }
  };

  function cleanMoney(v){
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) && n >= 0 ? Math.round(n) : 0;
  }
  function cleanRate(v, fallback){
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v));
    if (!isFinite(n)) return fallback;
    return Math.max(0, Math.min(90, n));
  }

  function calculateMargin(raw){
    raw = raw || {};
    var salePrice = cleanMoney(raw.salePrice);
    var customerShipping = cleanMoney(raw.customerShipping);
    var costPrice = cleanMoney(raw.costPrice);
    var sellerShipping = cleanMoney(raw.sellerShipping);
    var packagingCost = cleanMoney(raw.packagingCost);
    var adCost = cleanMoney(raw.adCost);
    var feeRate = cleanRate(raw.feeRate, 5.63);
    var shippingFeeRate = cleanRate(raw.shippingFeeRate, 3.63);
    var taxMode = raw.taxMode === 'simplified' || raw.taxMode === 'none' ? raw.taxMode : 'general';

    var totalRevenue = salePrice + customerShipping;
    var productFee = Math.round(salePrice * (feeRate / 100));
    var shippingFee = Math.round(customerShipping * (shippingFeeRate / 100));
    var marketFee = productFee + shippingFee;
    var settlement = totalRevenue - marketFee;
    var directCosts = costPrice + sellerShipping + packagingCost + adCost;

    // 부가세 추정 (모든 금액을 부가세 포함가로 입력했다고 가정한 실무 약식 추정치)
    var estimatedVat = 0;
    if (taxMode === 'general') {
      var salesVat = totalRevenue / 11;
      var deductibleVat = (directCosts + marketFee) / 11;
      estimatedVat = Math.max(0, Math.round(salesVat - deductibleVat));
    } else if (taxMode === 'simplified') {
      // 소매업 간이과세 부가가치율 15% × 세율 10% = 공급대가의 약 1.5% 약식 기준
      estimatedVat = Math.max(0, Math.round((totalRevenue / 1.1) * 0.015));
    }

    var netProfit = settlement - directCosts - estimatedVat;
    var marginRate = salePrice > 0 ? (netProfit / salePrice) * 100 : 0;
    var roiRate = costPrice > 0 ? (netProfit / costPrice) * 100 : 0;

    // 광고비 제외 건당 공헌이익 → 손익분기 ROAS = (판매가 ÷ 광고 전 순이익) × 100
    var profitBeforeAd = (settlement - (costPrice + sellerShipping + packagingCost));
    if (taxMode === 'general') {
      var vatBeforeAd = Math.max(0, Math.round((totalRevenue - (costPrice + sellerShipping + packagingCost + marketFee)) / 11));
      profitBeforeAd -= vatBeforeAd;
    } else if (taxMode === 'simplified') {
      profitBeforeAd -= estimatedVat;
    }
    var breakEvenRoas = profitBeforeAd > 0 && salePrice > 0 ? Math.ceil((salePrice / profitBeforeAd) * 100) : null;

    // 손익분기 최소 판매가: 수수료율(f)을 감안해 순이익 >= 0 이 되는 최소 판매가(10원 단위 올림)
    var fRatio = 1 - feeRate / 100;
    var netShippingDiff = (sellerShipping - (customerShipping - shippingFee));
    var baseNeeded = costPrice + packagingCost + adCost + netShippingDiff;
    var breakEvenPrice = fRatio > 0.05 ? Math.max(0, Math.ceil((baseNeeded / fRatio) / 10) * 10) : 0;

    return {
      salePrice: salePrice,
      customerShipping: customerShipping,
      totalRevenue: totalRevenue,
      feeRate: feeRate,
      shippingFeeRate: shippingFeeRate,
      productFee: productFee,
      shippingFee: shippingFee,
      marketFee: marketFee,
      settlement: settlement,
      costPrice: costPrice,
      sellerShipping: sellerShipping,
      packagingCost: packagingCost,
      adCost: adCost,
      directCosts: directCosts,
      taxMode: taxMode,
      estimatedVat: estimatedVat,
      netProfit: netProfit,
      marginRate: Number(marginRate.toFixed(1)),
      roiRate: Number(roiRate.toFixed(1)),
      profitBeforeAd: profitBeforeAd,
      breakEvenRoas: breakEvenRoas,
      breakEvenPrice: breakEvenPrice
    };
  }

  function formatWon(n){
    var sign = n < 0 ? '-' : '';
    var abs = Math.abs(Math.round(n || 0));
    return sign + String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
  }

  function bindDom(){
    var root = document.getElementById('margin-app');
    if (!root) return;
    var elPreset = document.getElementById('mc-preset');
    var elFee = document.getElementById('mc-fee');
    var elShipFee = document.getElementById('mc-ship-fee');
    var elSale = document.getElementById('mc-sale');
    var elCustShip = document.getElementById('mc-cust-ship');
    var elCost = document.getElementById('mc-cost');
    var elSellerShip = document.getElementById('mc-seller-ship');
    var elPack = document.getElementById('mc-pack');
    var elAd = document.getElementById('mc-ad');
    var elTax = document.getElementById('mc-tax');
    var elStatus = document.getElementById('mc-status');
    var btnCopy = document.getElementById('mc-copy');
    var btnReset = document.getElementById('mc-reset');

    function setOut(id, txt, isLoss){
      var node = document.getElementById(id);
      if (!node) return;
      node.textContent = txt;
      if (node.parentNode && node.parentNode.classList) {
        node.parentNode.classList.toggle('over', !!isLoss);
      }
    }

    function currentResult(){
      return calculateMargin({
        salePrice: elSale.value,
        customerShipping: elCustShip.value,
        costPrice: elCost.value,
        sellerShipping: elSellerShip.value,
        packagingCost: elPack.value,
        adCost: elAd.value,
        feeRate: elFee.value,
        shippingFeeRate: elShipFee.value,
        taxMode: elTax.value
      });
    }

    function update(){
      var r = currentResult();
      var loss = r.netProfit < 0;
      setOut('out-profit', formatWon(r.netProfit), loss);
      setOut('out-margin', r.marginRate.toFixed(1) + '%', loss);
      setOut('out-settlement', formatWon(r.settlement), false);
      setOut('out-fee', formatWon(r.marketFee), false);
      setOut('out-vat', formatWon(r.estimatedVat), false);
      setOut('out-bep', formatWon(r.breakEvenPrice), false);
      setOut('out-roas', r.breakEvenRoas ? r.breakEvenRoas + '%' : '수익 부족', !r.breakEvenRoas);
      setOut('out-roi', r.roiRate.toFixed(1) + '%', r.roiRate < 0);
    }

    elPreset.addEventListener('change', function(){
      var p = MARKET_PRESETS[elPreset.value];
      if (p && elPreset.value !== 'custom') {
        elFee.value = p.feeRate;
        elShipFee.value = p.shippingFeeRate;
      }
      update();
    });
    [elFee, elShipFee].forEach(function(inp){
      inp.addEventListener('input', function(){
        var p = MARKET_PRESETS[elPreset.value];
        if (p && (parseFloat(elFee.value) !== p.feeRate || parseFloat(elShipFee.value) !== p.shippingFeeRate)) {
          elPreset.value = 'custom';
        }
        update();
      });
    });
    [elSale, elCustShip, elCost, elSellerShip, elPack, elAd, elTax].forEach(function(inp){
      inp.addEventListener('input', update);
      inp.addEventListener('change', update);
    });

    if (btnCopy) btnCopy.addEventListener('click', function(){
      var r = currentResult();
      var summary = [
        '[오픈마켓 마진 계산 결과]',
        '판매가: ' + formatWon(r.salePrice) + ' (고객 배송비 ' + formatWon(r.customerShipping) + ')',
        '마켓 수수료(' + r.feeRate + '%): ' + formatWon(r.marketFee),
        '정산 예정액: ' + formatWon(r.settlement),
        '원가·물류·광고비: ' + formatWon(r.directCosts) + ' / 예상 부가세: ' + formatWon(r.estimatedVat),
        '건당 순이익: ' + formatWon(r.netProfit) + ' (순마진율 ' + r.marginRate.toFixed(1) + '%)',
        '손익분기 판매가: ' + formatWon(r.breakEvenPrice) + (r.breakEvenRoas ? ' / 손익분기 ROAS: ' + r.breakEvenRoas + '%' : '')
      ].join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(function(){
          if (elStatus) { elStatus.textContent = '계산 요약을 클립보드에 복사했습니다.'; elStatus.className = 'status ok'; }
        }, function(){});
      }
    });

    if (btnReset) btnReset.addEventListener('click', function(){
      elPreset.value = 'smartstore';
      elFee.value = MARKET_PRESETS.smartstore.feeRate;
      elShipFee.value = MARKET_PRESETS.smartstore.shippingFeeRate;
      elSale.value = '29000';
      elCustShip.value = '3000';
      elCost.value = '12000';
      elSellerShip.value = '3000';
      elPack.value = '500';
      elAd.value = '1500';
      elTax.value = 'general';
      if (elStatus) { elStatus.textContent = '기본 예시 값으로 초기화했습니다.'; elStatus.className = 'status'; }
      update();
    });

    update();
  }

  var api = { MARKET_PRESETS: MARKET_PRESETS, calculateMargin: calculateMargin, formatWon: formatWon };
  if (typeof window !== 'undefined') {
    window.PBMarginCalc = api;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindDom);
    else bindDom();
  }
  if (typeof module !== 'undefined') module.exports = api;
})();
