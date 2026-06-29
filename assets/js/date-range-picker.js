(function () {
  'use strict';

  var CALENDAR_SVG = '<svg viewBox="64 64 896 896" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M880 184H712v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H384v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zM184 392V256h128v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h256v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h128v136H184z"></path></svg>';
  var SWAP_SVG = '<svg viewBox="0 0 1024 1024" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M873.1 596.2l-164-208A32 32 0 00684 376h-64.8c-6.7 0-10.4 7.7-6.3 13l144.3 183H152c-4.4 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h695.9c26.8 0 41.7-30.8 25.2-51.8z"></path></svg>';
  var WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

  var dropdown = null;
  var activePicker = null;
  var viewYear = 0;
  var viewMonth = 0;
  var hoverDate = null;
  var dropdownEventsBound = false;

  function isPickingEnd(picker) {
    return !!(picker && picker._drpPickingEnd);
  }

  function setPickingEnd(picker, value) {
    if (picker) picker._drpPickingEnd = !!value;
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseDate(str) {
    if (!str) return null;
    var parts = String(str).split('-');
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10) - 1;
    var day = parseInt(parts[2], 10);
    if (!y || m < 0 || m > 11 || !day) return null;
    var d = new Date(y, m, day);
    if (d.getFullYear() !== y || d.getMonth() !== m || d.getDate() !== day) return null;
    return d;
  }

  function sameDay(a, b) {
    return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function isSinglePicker(picker) {
    return picker.classList.contains('date-picker');
  }

  function dateRangePickerHtml(opts) {
    opts = opts || {};
    var width = opts.width || '300px';
    var startField = opts.startField || 'dateStart';
    var endField = opts.endField || 'dateEnd';
    return '<div class="date-range-picker" data-field-start="' + escapeAttr(startField) + '" data-field-end="' + escapeAttr(endField) + '" style="width:' + width + '">' +
      '<div class="date-range-part date-range-part-start"><input type="text" readonly data-part="start" placeholder="开始日期" autocomplete="off"></div>' +
      '<span class="date-range-sep-icon" aria-hidden="true">' + SWAP_SVG + '</span>' +
      '<div class="date-range-part date-range-part-end"><input type="text" readonly data-part="end" placeholder="结束日期" autocomplete="off"></div>' +
      '<span class="date-range-suffix" aria-hidden="true">' + CALENDAR_SVG + '</span>' +
      '</div>';
  }

  function datePickerHtml(opts) {
    opts = opts || {};
    var width = opts.width || '200px';
    var field = opts.field || '';
    var placeholder = opts.placeholder || '请选择日期';
    var value = opts.value || '';
    var fieldAttr = field ? ' data-field="' + escapeAttr(field) + '"' : '';
    return '<div class="date-picker" style="width:' + width + '">' +
      '<input type="text" readonly data-part="value"' + fieldAttr + ' placeholder="' + escapeAttr(placeholder) + '" value="' + escapeAttr(value) + '" autocomplete="off">' +
      '<span class="date-picker-suffix" aria-hidden="true">' + CALENDAR_SVG + '</span>' +
      '</div>';
  }

  function getRangeInputs(picker) {
    return {
      start: picker.querySelector('[data-part="start"]'),
      end: picker.querySelector('[data-part="end"]'),
    };
  }

  function getSingleInput(picker) {
    return picker.querySelector('[data-part="value"]');
  }

  function getValue(picker) {
    if (isSinglePicker(picker)) {
      var input = getSingleInput(picker);
      var val = input ? input.value : '';
      return { start: val, end: val, value: val };
    }
    var inputs = getRangeInputs(picker);
    return {
      start: inputs.start ? inputs.start.value : '',
      end: inputs.end ? inputs.end.value : '',
      value: '',
    };
  }

  function syncPickerState(picker) {
    var val = getValue(picker);
    if (isSinglePicker(picker)) {
      picker.classList.toggle('has-value', !!val.value);
      return;
    }
    picker.classList.toggle('has-value', !!(val.start || val.end));
    picker.classList.toggle('has-start', !!val.start);
    picker.classList.toggle('has-end', !!val.end);
  }

  function setValue(picker, start, end) {
    if (isSinglePicker(picker)) {
      var input = getSingleInput(picker);
      if (input) input.value = start || end || '';
      syncPickerState(picker);
      return;
    }
    var inputs = getRangeInputs(picker);
    if (inputs.start) inputs.start.value = start || '';
    if (inputs.end) inputs.end.value = end || '';
    syncPickerState(picker);
  }

  function clearPicker(picker) {
    if (isSinglePicker(picker)) setValue(picker, '', '');
    else setValue(picker, '', '');
    setPickingEnd(picker, false);
    picker.classList.remove('is-open');
  }

  function bindDropdownEvents() {
    if (!dropdown || dropdownEventsBound) return;
    dropdownEventsBound = true;
    dropdown.addEventListener('click', function (e) {
      var btn = e.target.closest('.date-range-day[data-date]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      selectDate(parseDate(btn.getAttribute('data-date')));
    });
    dropdown.addEventListener('mouseover', function (e) {
      var btn = e.target.closest('.date-range-day[data-date]');
      if (!btn || !activePicker || isSinglePicker(activePicker) || !isPickingEnd(activePicker)) return;
      hoverDate = parseDate(btn.getAttribute('data-date'));
      refreshRangeHover();
    });
  }

  function isDateDisabled(picker, date) {
    if (!picker || !date || picker.getAttribute('data-disable-past') !== '1') return false;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  }

  function dayClassNames(current, today, single, startDate, endDate, picker) {
    var cls = ['date-range-day'];
    if (sameDay(current, today)) cls.push('is-today');
    if (isDateDisabled(picker, current)) cls.push('is-disabled');
    if (single) {
      if (startDate && sameDay(current, startDate)) cls.push('is-start', 'is-end');
      return cls;
    }
    if (startDate && sameDay(current, startDate)) cls.push('is-start');
    if (endDate && sameDay(current, endDate)) cls.push('is-end');
    if (startDate && endDate && current > startDate && current < endDate) cls.push('is-in-range');
    if (!endDate && startDate && hoverDate && isPickingEnd(activePicker)) {
      var rangeStart = startDate < hoverDate ? startDate : hoverDate;
      var rangeEnd = startDate < hoverDate ? hoverDate : startDate;
      if (current > rangeStart && current < rangeEnd) cls.push('is-in-range');
      if (sameDay(current, hoverDate)) cls.push('is-hover-end');
    }
    return cls;
  }

  function refreshRangeHover() {
    if (!dropdown || !activePicker) return;
    var val = getValue(activePicker);
    var single = isSinglePicker(activePicker);
    var startDate = single ? parseDate(val.value) : parseDate(val.start);
    var endDate = single ? null : parseDate(val.end);
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    dropdown.querySelectorAll('.date-range-day[data-date]').forEach(function (btn) {
      var date = parseDate(btn.getAttribute('data-date'));
      btn.className = dayClassNames(date, today, single, startDate, endDate, activePicker).join(' ');
    });
  }

  function ensureDropdown() {
    if (dropdown) return dropdown;
    dropdown = document.createElement('div');
    dropdown.className = 'date-range-dropdown';
    dropdown.hidden = true;
    document.body.appendChild(dropdown);
    bindDropdownEvents();
    document.addEventListener('click', function (e) {
      if (!activePicker) return;
      if (activePicker.contains(e.target) || dropdown.contains(e.target)) return;
      closeDropdown();
    });
    window.addEventListener('resize', closeDropdown);
    window.addEventListener('scroll', function (e) {
      if (!activePicker || dropdown.hidden) return;
      var target = e.target;
      if (target === document || target === document.documentElement) return;
      if (dropdown.contains(target)) return;
      if (activePicker.contains(target)) return;
      closeDropdown();
    }, true);
    return dropdown;
  }

  function closeDropdown() {
    if (!dropdown) return;
    dropdown.hidden = true;
    if (activePicker) activePicker.classList.remove('is-open');
    activePicker = null;
    hoverDate = null;
  }

  function positionDropdown(picker) {
    var rect = picker.getBoundingClientRect();
    var top = rect.bottom + 4;
    var left = rect.left;
    dropdown.style.top = top + 'px';
    dropdown.style.left = left + 'px';
    var panelW = dropdown.offsetWidth || 288;
    if (left + panelW > window.innerWidth - 8) {
      dropdown.style.left = Math.max(8, window.innerWidth - panelW - 8) + 'px';
    }
    if (top + 320 > window.innerHeight - 8) {
      dropdown.style.top = Math.max(8, rect.top - 320 - 4) + 'px';
    }
  }

  function monthTitle(year, month) {
    return year + '年' + pad(month + 1) + '月';
  }

  function renderCalendar() {
    if (!dropdown || !activePicker) return;
    var val = getValue(activePicker);
    var single = isSinglePicker(activePicker);
    var startDate = single ? parseDate(val.value) : parseDate(val.start);
    var endDate = single ? null : parseDate(val.end);
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    var first = new Date(viewYear, viewMonth, 1);
    var startWeekday = first.getDay();
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    var cells = '';
    for (var i = 0; i < startWeekday; i++) {
      cells += '<span class="date-range-day is-empty"></span>';
    }
    for (var day = 1; day <= daysInMonth; day++) {
      var current = new Date(viewYear, viewMonth, day);
      var iso = formatDate(current);
      var cls = dayClassNames(current, today, single, startDate, endDate, activePicker);
      cells += '<button type="button" class="' + cls.join(' ') + '" data-date="' + iso + '">' + day + '</button>';
    }

    dropdown.innerHTML =
      '<div class="date-range-cal-hd">' +
      '<button type="button" class="date-range-nav" data-nav="prev" aria-label="上个月">‹</button>' +
      '<span class="date-range-cal-title">' + monthTitle(viewYear, viewMonth) + '</span>' +
      '<button type="button" class="date-range-nav" data-nav="next" aria-label="下个月">›</button>' +
      '</div>' +
      '<div class="date-range-weekdays">' + WEEKDAYS.map(function (w) {
        return '<span>' + w + '</span>';
      }).join('') + '</div>' +
      '<div class="date-range-days">' + cells + '</div>';

    dropdown.querySelector('[data-nav="prev"]').addEventListener('click', function (e) {
      e.stopPropagation();
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderCalendar();
    });
    dropdown.querySelector('[data-nav="next"]').addEventListener('click', function (e) {
      e.stopPropagation();
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderCalendar();
    });
  }

  function selectDate(date) {
    if (!activePicker || !date) return;
    if (isDateDisabled(activePicker, date)) return;
    if (isSinglePicker(activePicker)) {
      setValue(activePicker, formatDate(date), '');
      closeDropdown();
      return;
    }
    var val = getValue(activePicker);
    var startDate = parseDate(val.start);
    var endDate = parseDate(val.end);

    if (!startDate || (startDate && endDate) || (startDate && date < startDate && !isPickingEnd(activePicker))) {
      setValue(activePicker, formatDate(date), '');
      setPickingEnd(activePicker, true);
      hoverDate = null;
    } else {
      var start = startDate;
      var end = date;
      if (end < start) {
        var tmp = start;
        start = end;
        end = tmp;
      }
      setValue(activePicker, formatDate(start), formatDate(end));
      setPickingEnd(activePicker, false);
      hoverDate = null;
      closeDropdown();
      return;
    }
    renderCalendar();
  }

  function openDropdown(picker, focusEnd) {
    ensureDropdown();
    var val = getValue(picker);
    var single = isSinglePicker(picker);
    var anchor = single
      ? (parseDate(val.value) || new Date())
      : (parseDate(focusEnd ? val.end : val.start) || parseDate(val.start) || new Date());
    viewYear = anchor.getFullYear();
    viewMonth = anchor.getMonth();
    activePicker = picker;
    setPickingEnd(picker, single ? false : !!(val.start && !val.end) || focusEnd);
    hoverDate = null;
    picker.classList.add('is-open');
    dropdown.hidden = false;
    renderCalendar();
    positionDropdown(picker);
  }

  function bindPicker(picker) {
    if (picker.dataset.drpBound === '1') return;
    picker.dataset.drpBound = '1';
    syncPickerState(picker);

    picker.addEventListener('click', function (e) {
      e.stopPropagation();
      if (activePicker === picker && dropdown && !dropdown.hidden) {
        closeDropdown();
        return;
      }
      var part = e.target.closest('[data-part]');
      openDropdown(picker, !isSinglePicker(picker) && part && part.getAttribute('data-part') === 'end');
    });
  }

  function initDatePickers(scope) {
    var root = scope || document;
    root.querySelectorAll('.date-range-picker, .date-picker').forEach(bindPicker);
  }

  window.DateRangePicker = {
    html: dateRangePickerHtml,
    singleHtml: datePickerHtml,
    init: initDatePickers,
    clear: clearPicker,
    getValue: getValue,
    setValue: setValue,
  };
})();
