---
name: Саундчек
description: "Рабочий редактор сценической схемы и монохромный лист A4 для звукорежиссёра."
colors:
  primary: "#ffda81"
  print-button-text: "#20201d"
  print-button-hover: "#ffe8ac"
  signal-blue: "#a4c9f5"
  danger: "#ffb1b8"
  canvas: "#080f1c"
  panel: "#151f2c"
  field: "#101927"
  edge: "#34445a"
  ink: "#edf2fb"
  muted: "#a4b4ca"
  secondary-fill: "#1d2b3d"
  secondary-hover: "#273951"
  stage-frame: "#101a2a"
  marker: "#192b42"
  marker-selected: "#343025"
  row-selected: "#282821"
  count-fill: "#1c2d43"
  paper: "#fff"
  print-ink: "#000"
  print-grid: "#888"
  print-row-rule: "#777"
typography:
  display:
    fontFamily: "system-ui, sans-serif"
    fontSize: "clamp(2.15rem,4vw,3.05rem)"
    fontWeight: 760
    lineHeight: 1.08
    letterSpacing: "-.04em"
  title:
    fontSize: "1.3rem"
    lineHeight: 1.2
    letterSpacing: "-.025em"
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "16px"
    lineHeight: 1.45
  label:
    fontSize: ".8rem"
  button:
    fontSize: ".875rem"
    fontWeight: 650
  print-body:
    fontFamily: "Arial, sans-serif"
    fontSize: "10pt"
    lineHeight: 1.25
  print-title:
    fontSize: "33pt"
    lineHeight: 1.05
    letterSpacing: "-.035em"
rounded:
  control: "7px"
  stage: "8px"
  count-and-dialog: "12px"
  panel: "13px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  panel-stack: "16px"
  panel-inset: "19px"
  workspace-gap: "20px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.print-button-text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: ".5rem .85rem"
  button-primary-hover:
    backgroundColor: "{colors.print-button-hover}"
  button-secondary:
    backgroundColor: "{colors.secondary-fill}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: ".5rem .72rem"
  button-secondary-hover:
    backgroundColor: "{colors.secondary-hover}"
  button-quiet-danger:
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: ".5rem .45rem"
  text-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: ".56rem .67rem"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
  stage-frame:
    backgroundColor: "{colors.stage-frame}"
    rounded: "{rounded.stage}"
  channel-count:
    backgroundColor: "{colors.count-fill}"
    textColor: "{colors.signal-blue}"
    typography: "{typography.label}"
    rounded: "{rounded.count-and-dialog}"
    padding: "1px 9px"
  stage-marker:
    backgroundColor: "{colors.marker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 4px"
  stage-marker-selected:
    backgroundColor: "{colors.marker-selected}"
  channel-row-selected:
    backgroundColor: "{colors.row-selected}"
---

# Design System: Саундчек

## Overview

**Creative North Star: "Рабочий лист звукорежиссёра"**

Сцена и список входов читаются как один рабочий лист, а не как промостраница. Экранный редактор использует тёмно-синюю основу и медово-жёлтый сигнал; печатный лист передаёт ту же структуру текстом и линиями. Токены сняты с `site/styles.css` и `site/index.html`; рамки задачи — в `PRODUCT.md` и `docs/editor-direction.md`.

**Key Characteristics:**
- Сцена со стороны зрителя — самая большая рабочая область.
- Выделение связывает музыканта на сцене с его строками каналов.
- Печатный лист не зависит от цвета и не содержит элементов управления.

## Colors

- **Primary — медовый:** главная кнопка печати и выбранный музыкант с его номерами каналов. Для выбранной метки и строк таблицы предусмотрены разные приглушённые тёплые фоны.
- **Secondary — сигнальный голубой:** клавиатурный фокус, обычные номера каналов и ориентиры. Розовый — текст удаления и ошибка сохранения, не выделение.
- **Neutral — тёмно-синяя основа:** холодные тонкие границы отделяют панели и поля; светлый текст несёт данные, приглушённый — подписи и подсказки. В печати текст чёрный на белом, серый используется только для направляющих и линий строк.

## Typography

На экране — `system-ui` без внешних шрифтов: плотный заголовок, меньшие заголовки панелей и компактные подписи. Номера каналов набираются табличными цифрами. Верхний регистр с разрядкой отмечает задник, а не все подписи. На листе — Arial; название группы крупнее разделов, номера каналов выделены полужирным.

## Layout

Экран: верхняя полоса с логотипом и печатью, затем заголовок и поле группы. Контейнер до 1272px; рабочая сетка 1.95:1 с правой колонкой не уже 320px. Слева сцена, справа инспектор над каналами. При ширине до 880px порядок становится вертикальным: сцена → инспектор → каналы. До 565px поля страницы — 14px с каждой стороны, сцена высотой 292px.

Печать: портретный A4, поля 14mm по вертикали и 15mm по горизонтали. Название группы → схема 3×3 высотой 85mm → таблица «Канал / Источник / Музыкант / Вход». Для 11–16 каналов или длинных подписей компактный вариант уменьшает вертикальные поля до 10mm, высоту схемы до 66mm, уплотняет таблицу и скрывает колонтитул; строки таблицы не разрываются. На сенсорном экране свободные клетки обозначены знаком «+», пока выбран музыкант.

## Elevation & Depth

Теней нет: экран разделён синими градиентами фона и верхней полосы, сплошными поверхностями панелей и полей, тонкими границами. Затемняющая подложка отделяет диалог. На листе иерархию задают толщина и тип линий.

## Shapes

Мягкие прямоугольники: умеренные скругления элементов управления, больше — у панелей. Точки внутри сцены и пунктирные границы ячеек не заменяют контрастную линию края со стороны зала. Печатные рамки прямоугольные, без скруглений.

## Components

- **Кнопки и поля.** Медовая печать; синие вторичные кнопки добавления; тихое розовое удаление. Минимальная высота обычных кнопок и полей — 42px. Наведение меняет обводку или заливку; клавиатурный фокус — голубая обводка 2px с отступом 3px.
- **Сцена и метки.** Задник сверху; «Зал / зрители» со стрелками и усиленной линией снизу. Метка содержит пиктограмму, имя, инструмент и номера при наличии подключений; выбранная показывает также ручку перетаскивания. Ячейка назначения получает голубой пунктир. Состояния меняются без CSS-анимаций.
- **Каналы.** Счётчик в заголовке, тонкие горизонтальные разделители, имя музыканта вторым рядом внутри ячейки источника. Строки выбранного музыканта отзываются тёплой плашкой и медовым номером; печатные строки не подсвечиваются.

## Do's and Don'ts

- **Do** Сохраняйте край «Зал / зрители» и порядок «сцена → каналы» на листе.
- **Do** Связывайте выделенную метку и её каналы, не меняя номера при перемещении.
- **Don't** Не переносите в печать цвет выбора, точечный фон и элементы управления.
