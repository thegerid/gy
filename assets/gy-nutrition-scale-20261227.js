import { r as React } from "./index-D_dDX4I9.js";

const h = React.createElement;
const fmt = new Intl.NumberFormat("ru-RU");

export const nutritionGroups = [
  ["Основное блюдо", [
    ["Куриное филе", 1500, "г"],
    ["Макароны (сухие)", 1050, "г"],
    ["Шампиньоны", 450, "г"],
    ["Сливки 10%", 340, "мл"],
    ["Вода для соуса", 340, "мл"],
    ["Оливковое масло", 60, "г"],
    ["Чеснок", 6, "зуб."],
    ["Соль и специи", null, ""],
  ]],
  ["Дополнительно", [
    ["Пармезан", 90, "г"],
    ["Брокколи", 600, "г"],
  ]],
  ["Завтрак и перекус", [
    ["Яйца", 9, "шт."],
    ["Батон", 240, "г"],
    ["Бананы", 3, "шт."],
    ["Яблоки", 3, "шт."],
  ]],
];

export function parseNutritionDays(value) {
  if (!/^\d+$/.test(value)) return null;
  try {
    const days = BigInt(value);
    return days > 0n ? days : null;
  } catch {
    return null;
  }
}

const DEFAULT_SCALE = Object.freeze({num:1n,den:1n});
function gcd(a,b) { while(b!==0n) [a,b]=[b,a%b]; return a; }
function reducedScale(num,den) {
  const divisor=gcd(num,den);
  return {num:num/divisor,den:den/divisor};
}
function isPieces(row) { return row[2]==="шт." || row[2]==="зуб."; }
function parsePositiveAmount(raw,allowFraction) {
  const value=raw.trim().replace(",",".");
  if (!(allowFraction ? /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/ : /^\d+$/).test(value)) return null;
  try {
    const [whole,fraction=""]=value.split(".");
    const den=10n**BigInt(fraction.length);
    const num=BigInt(whole||"0")*den+BigInt(fraction||"0");
    return num>0n ? {num,den} : null;
  } catch { return null; }
}
// A typed amount refers to the current period and becomes the new common
// multiplier for every ingredient, rather than a second independent value.
export function nutritionScaleForAmount(row,days,raw) {
  if (days===null || days<1n || !row[1]) return null;
  const amount=parsePositiveAmount(raw,isPieces(row));
  if (!amount) return null;
  return reducedScale(amount.num*3n,amount.den*BigInt(row[1])*days);
}
export function nutritionAmountInput(row,days,scale=DEFAULT_SCALE) {
  if (days===null || row[1]===null) return "";
  const den=3n*scale.den;
  const num=BigInt(row[1])*days*scale.num;
  if (!isPieces(row)) return roundDivide(num,den).toString();
  const hundredths=roundDivide(num*100n,den);
  const fraction=(hundredths%100n).toString().padStart(2,"0").replace(/0+$/,"");
  return (hundredths/100n).toString()+(fraction?","+fraction:"");
}
export function nutritionQuantity(row, days,scale=DEFAULT_SCALE) {
  if (row[1]===null) return "По вкусу";
  if (days===null) return "—";
  const [whole, fraction]=nutritionAmountInput(row,days,scale).split(",");
  return fmt.format(BigInt(whole))+(fraction?","+fraction:"")+" "+row[2];
}
export function nutritionCopyText(days,scale=DEFAULT_SCALE) {
  return [
    "Рацион: " + fmt.format(days) + " дн. · " + fmt.format(days * 2n) + " основных порций",
    ...nutritionGroups.flatMap(([title, rows]) => [
      "", title,
      ...rows.map(row => row[0] + " — " + nutritionQuantity(row, days,scale)),
    ]),
  ].join("\n");
}
function getStoredScale(uid) {
  if (!uid) return DEFAULT_SCALE;
  try {
    const saved=JSON.parse(localStorage.getItem("gy:nutrition-scale:v1:"+uid));
    if (typeof saved?.num!=="string"||typeof saved?.den!=="string"||!/^\d+$/.test(saved.num)||!/^\d+$/.test(saved.den))return DEFAULT_SCALE;
    const num=BigInt(saved.num),den=BigInt(saved.den);
    return num>0n&&den>0n?reducedScale(num,den):DEFAULT_SCALE;
  } catch { return DEFAULT_SCALE; }
}
function persistScale(uid,scale) {
  if (!uid) return;
  try {
    if (scale.num===scale.den) localStorage.removeItem("gy:nutrition-scale:v1:"+uid);
    else localStorage.setItem("gy:nutrition-scale:v1:"+uid,JSON.stringify({num:scale.num.toString(),den:scale.den.toString()}));
  } catch {}
}

// Reference per 100 g: USDA SR Legacy and representative Russian product
// labels for dry pasta, 10% cream and sliced white bread. Approximate
// edible unit weights: garlic clove 3g, egg 50g, banana 118g, apple 182g.
export const nutritionReference = {
  "Куриное филе": [120,22.5,2.62,0],
  "Макароны (сухие)": [350,12,1.5,70.5],
  "Шампиньоны": [22,3.09,0.34,3.26],
  "Сливки 10%": [118,2.6,10,4.4],
  "Оливковое масло": [884,0,100,0],
  "Чеснок": [149,6.36,0.5,33.06],
  "Пармезан": [392,35.75,25.83,3.22],
  "Брокколи": [34,2.82,0.37,6.64],
  "Яйца": [143,12.56,9.51,0.72],
  "Батон": [260,7.5,3,51],
  "Бананы": [89,1.09,0.33,22.84],
  "Яблоки": [52,0.26,0.17,13.81],
};
const pieceWeight = {"Чеснок":3, "Яйца":50, "Бананы":118, "Яблоки":182};
function nutritionFixedSums(groups) {
  const sums = [0n,0n,0n,0n];
  for (const [,rows] of groups) for (const [name,quantity] of rows) {
    const values = nutritionReference[name];
    if (!values || quantity === null) continue;
    const grams = BigInt(quantity * (pieceWeight[name] ?? 1));
    values.forEach((value,i)=> { sums[i] += BigInt(Math.round(value * 100)) * grams; });
  }
  return sums;
}
function roundDivide(num,den) { return (num + den / 2n) / den; }
// Fixed-point arithmetic avoids accumulating rounding errors and supports any
// positive integer day count without Number overflow.
export function nutritionTotal(days,scale=DEFAULT_SCALE) {
  if (days === null || typeof days !== "bigint" || days < 1n) return null;
  return nutritionFixedSums(nutritionGroups).map(sum=>roundDivide(sum*days*scale.num,30000n*scale.den));
}
export function nutritionPerPortion(scale=DEFAULT_SCALE) {
  return nutritionFixedSums(nutritionGroups.slice(0,2)).map(sum=>roundDivide(sum*scale.num,60000n*scale.den));
}
function MacroGrid({values}) {
  return h("div",{className:"gy-nutrition__macro-grid"},
    ...["Ккал","Белки","Жиры","Углеводы"].map((label,i)=>
      h("div",{key:label},h("span",null,label),h("strong",null,
        values ? fmt.format(values[i])+(i===0?"":" г") : "—"))));
}

export function NutritionIcon({size = 21, ...props}) {
  return h("svg", {
    ...props, width:size, height:size, viewBox:"0 0 24 24", fill:"none",
    stroke:"currentColor", strokeWidth:2, strokeLinecap:"round", strokeLinejoin:"round",
    focusable:"false", "aria-hidden":"true",
  },
  h("path", {d:"M4 3v6a4 4 0 0 0 8 0V3M8 3v18"}),
  h("path", {d:"M20 3c-3.4 2.5-5 5.5-5 10h5m0-10v18"}));
}

export function NutritionPage({onBack,uid} = {}) {
  const [raw, setRaw] = React.useState("3");
  const [scale, setScale] = React.useState(()=>getStoredScale(uid));
  const [editing, setEditing] = React.useState(null);
  React.useEffect(()=>{persistScale(uid,scale)},[uid,scale]);
  const [copy, setCopy] = React.useState({outcome:"idle", value:""});
  const days = parseNutritionDays(raw);
  const titleId = React.useId();
  const dayId = React.useId();
  const tabId = React.useId();
  const panelId = React.useId();
  const errorId = React.useId();
  const valid = days !== null;
  const copyText = valid ? nutritionCopyText(days,scale) : "";
  const displayedCopy = copy.value === copyText ? copy.outcome : "idle";
  function change(next) {
    setEditing(null);
    setRaw(next);
    setCopy({outcome:"idle",value:""});
  }
  function step(delta) {
    const next = (days ?? 1n) + delta;
    change((next < 1n ? 1n : next).toString());
  }
  function updateIngredient(row,value) {
    setEditing({name:row[0],value});
    const next=nutritionScaleForAmount(row,days,value);
    if (next) {
      setScale(next);
      setCopy({outcome:"idle",value:""});
    }
  }
  function finishEditing() { setEditing(null); }
  function resetAmounts() {
    setEditing(null);
    setScale(DEFAULT_SCALE);
    setCopy({outcome:"idle",value:""});
  }
  function ingredientCell(row) {
    if (row[1]===null) return "По вкусу";
    const active=editing?.name===row[0];
    const value=active?editing.value:nutritionAmountInput(row,days,scale);
    const invalid=active&&!nutritionScaleForAmount(row,days,value);
    return h("div",{className:"gy-nutrition__amount"},
      h("input",{
        type:"text",inputMode:isPieces(row)?"decimal":"numeric",autoComplete:"off",
        value,disabled:!valid,"aria-label":"Количество "+row[0]+", "+row[2],
        "aria-invalid":invalid?true:undefined,
        onFocus:event=>{setEditing({name:row[0],value});event.currentTarget.select()},
        onChange:event=>updateIngredient(row,event.currentTarget.value),
        onBlur:finishEditing,
        onKeyDown:event=>{if(event.key==="Enter")event.currentTarget.blur()},
      }),
      h("span",{className:"gy-nutrition__unit"},row[2]));
  }
  async function copyIngredients() {
    if (!valid) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopy({outcome:"copied", value:copyText});
    } catch {
      setCopy({outcome:"manual", value:copyText});
    }
  }

  const daily = nutritionTotal(1n,scale);
  const period = nutritionTotal(days,scale);
  const serving = nutritionPerPortion(scale);
  return h("section", {className:"gy-nutrition route-enter", "aria-labelledby":titleId},
    onBack && h("button",{type:"button",className:"back-link",onClick:onBack},
      h("svg",{width:18,height:18,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},
        h("path",{d:"m15 18-6-6 6-6"})), " К тренировкам"),
    h("div", {className:"gt-title gy-nutrition__heading"},
      h("h1", {id:titleId, tabIndex:-1}, "Питание")),
    h("div", {className:"gy-nutrition__tabs", role:"tablist", "aria-label":"Рационы"},
      h("button", {type:"button", role:"tab", id:tabId, "aria-controls":panelId, "aria-selected":true, className:"gy-nutrition__tab"}, "Мой рацион")),
    h("div", {className:"gy-nutrition__content", role:"tabpanel", id:panelId, "aria-labelledby":tabId},
      h("header", {className:"gy-nutrition__intro"},
        h("h2", null, "Курица, макароны и грибной соус"),
        h("p", null, "2 основные порции в день")),
      h("div", {className:"gy-nutrition__card gy-nutrition__calculator"},
        h("label", {htmlFor:dayId}, "Количество дней"),
        h("div", {className:"gy-nutrition__stepper"},
          h("button", {type:"button", "aria-label":"Уменьшить количество дней", disabled:valid && days <= 1n, onClick:()=>step(-1n)}, "−"),
          h("input", {id:dayId, type:"text", inputMode:"numeric", pattern:"[0-9]+", autoComplete:"off", value:raw,
            "aria-invalid":!valid, "aria-describedby":valid ? undefined : errorId,
            onChange:event=>change(event.currentTarget.value),
            onBlur:()=>{if(valid && raw!==days.toString())change(days.toString());}}),
          h("button", {type:"button", "aria-label":"Увеличить количество дней", onClick:()=>step(1n)}, "+")),
        !valid && h("p", {className:"gy-nutrition__error", id:errorId}, "Введите целое число от 1"),
        h("div", {className:"gy-nutrition__quick", role:"group", "aria-label":"Быстрый выбор количества дней"},
          ...[1,2,3,5,7].map(value=>h("button", {key:value,type:"button","aria-pressed":days===BigInt(value),onClick:()=>change(String(value))}, value))),
        h("div", {className:"gy-nutrition__summary", "aria-live":"polite", "aria-atomic":"true"},
          h("span", null, "Основных порций"),
          h("strong", null, valid ? fmt.format(days * 2n) : "—"))),
      h("div",{className:"gy-nutrition__edit-help"},
        h("p",{className:"gy-nutrition__note"},"Измените количество любого продукта — остальные пересчитаются пропорционально. Вес до приготовления."),
        h("button",{type:"button",className:"gy-nutrition__reset secondary",disabled:scale.num===scale.den,onClick:resetAmounts},"Сбросить")),
      ...nutritionGroups.map(([title,rows])=>h("div", {key:title,className:"gy-nutrition__card gy-nutrition__table"},
        h("table", null, h("caption", null,title),
          h("thead", {className:"gy-nutrition__sr-only"}, h("tr",null,h("th",{scope:"col"},"Ингредиент"),h("th",{scope:"col"},"Количество"))),
          h("tbody", null, ...rows.map(row=>h("tr",{key:row[0]},
            h("th",{scope:"row"},row[0]),h("td",null,ingredientCell(row)))))))),
      h("section",{className:"gy-nutrition__card gy-nutrition__macros","aria-label":"КБЖУ всего рациона"},
        h("h3",null,"КБЖУ всего рациона"),
        h("p",{className:"gy-nutrition__note"},"Включены все продукты: две основные порции, дополнительные ингредиенты, завтрак и перекус."),
        h("h4",null,"За день"),
        h(MacroGrid,{values:daily}),
        days !== 1n && h(React.Fragment,null,
          h("h4",null,valid?"За "+fmt.format(days)+" дн.":"За выбранный период"),
          h(MacroGrid,{values:period})),
        h("h4",null,"Одна основная порция с пармезаном и брокколи"),
        h(MacroGrid,{values:serving}),
        h("p",{className:"gy-nutrition__note"},"КБЖУ по скорректированным пропорциям до округления. Яйцо 50 г, банан 118 г, яблоко 182 г; сливки ≈ 1 г/мл.")),
      h("button", {type:"button",className:"gy-nutrition__copy",disabled:!valid,onClick:copyIngredients},
        displayedCopy==="copied"?"Список скопирован":"Копировать список"),
      displayedCopy==="manual"&&h("div",{className:"gy-nutrition__card"},
        h("p",null,"Выделите и скопируйте список:"),
        h("textarea",{readOnly:true,rows:8,value:copyText,"aria-label":"Список ингредиентов",onFocus:event=>event.currentTarget.select()})),
      h("span", {className:"gy-nutrition__sr-only",role:"status"},displayedCopy==="copied"?"Список скопирован в буфер обмена":"")));
}
