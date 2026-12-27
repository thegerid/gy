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

export function nutritionQuantity(row, days) {
  if (days === null) return "—";
  if (row[1] === null) return "По вкусу";
  // Divide by the original three days and round once, not per day.
  return fmt.format((BigInt(row[1]) * days + 1n) / 3n) + " " + row[2];
}

export function nutritionCopyText(days) {
  return [
    "Рацион: " + fmt.format(days) + " дн. · " + fmt.format(days * 2n) + " основных порций",
    ...nutritionGroups.flatMap(([title, rows]) => [
      "", title,
      ...rows.map(row => row[0] + " — " + nutritionQuantity(row, days)),
    ]),
  ].join("\n");
}

// Reference values per 100 g (cream: approximately 1 g/ml).
// USDA SR Legacy: chicken, mushrooms, oil, garlic; example dry pasta and
// 10% cream product labels. Six equal portions from the original recipe.
export const nutritionReference = {
  "Куриное филе": [120,22.5,2.62,0],
  "Макароны (сухие)": [350,12,1.5,70.5],
  "Шампиньоны": [22,3.09,0.34,3.26],
  "Сливки 10%": [118,2.6,10,4.4],
  "Оливковое масло": [884,0,100,0],
  "Чеснок": [149,6.36,0.5,33.06],
};
export function nutritionPerPortion() {
  const sums = [0,0,0,0];
  for (const [name,quantity,unit] of nutritionGroups[0][1]) {
    const values = nutritionReference[name];
    if (!values || quantity === null) continue;
    const grams = unit === "зуб." ? quantity * 3 : quantity;
    values.forEach((value,i)=> { sums[i] += value * grams / 100; });
  }
  return sums.map(sum=>Math.round(sum/6));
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

export function NutritionPage({onBack} = {}) {
  const [raw, setRaw] = React.useState("3");
  const [copy, setCopy] = React.useState({outcome:"idle", value:""});
  const days = parseNutritionDays(raw);
  const titleId = React.useId();
  const dayId = React.useId();
  const tabId = React.useId();
  const panelId = React.useId();
  const errorId = React.useId();
  const valid = days !== null;
  const copyText = valid ? nutritionCopyText(days) : "";
  const displayedCopy = copy.value === copyText ? copy.outcome : "idle";
  function change(next) {
    setRaw(next);
    setCopy({outcome:"idle",value:""});
  }
  function step(delta) {
    const next = (days ?? 1n) + delta;
    change((next < 1n ? 1n : next).toString());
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

  const [kcal,protein,fat,carb] = nutritionPerPortion();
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
      h("p", {className:"gy-nutrition__note"}, "Вес продуктов до приготовления"),
      ...nutritionGroups.map(([title,rows])=>h("div", {key:title,className:"gy-nutrition__card gy-nutrition__table"},
        h("table", null, h("caption", null,title),
          h("thead", {className:"gy-nutrition__sr-only"}, h("tr",null,h("th",{scope:"col"},"Ингредиент"),h("th",{scope:"col"},"Количество"))),
          h("tbody", null, ...rows.map(row=>h("tr",{key:row[0]},
            h("th",{scope:"row"},row[0]),h("td",null,nutritionQuantity(row,days)))))))),
      h("section",{className:"gy-nutrition__card gy-nutrition__macros","aria-label":"КБЖУ одной основной порции"},
        h("h3",null,"КБЖУ на порцию"),
        h("div",{className:"gy-nutrition__macro-grid"},
          ...[["Ккал",kcal],["Белки",protein+" г"],["Жиры",fat+" г"],["Углеводы",carb+" г"]].map(([label,value])=>
            h("div",{key:label},h("span",null,label),h("strong",null,typeof value==="number" ? fmt.format(value) : value)))),
        h("p",{className:"gy-nutrition__note"},"Ориентировочно. Основное блюдо с маслом, без дополнительных ингредиентов и завтрака.")),
      h("button", {type:"button",className:"gy-nutrition__copy",disabled:!valid,onClick:copyIngredients},
        displayedCopy==="copied"?"Список скопирован":"Копировать список"),
      displayedCopy==="manual"&&h("div",{className:"gy-nutrition__card"},
        h("p",null,"Выделите и скопируйте список:"),
        h("textarea",{readOnly:true,rows:8,value:copyText,"aria-label":"Список ингредиентов",onFocus:event=>event.currentTarget.select()})),
      h("span", {className:"gy-nutrition__sr-only",role:"status"},displayedCopy==="copied"?"Список скопирован в буфер обмена":"")));
}
