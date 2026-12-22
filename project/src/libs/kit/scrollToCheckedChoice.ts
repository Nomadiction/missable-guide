// Centers the checked choice by moving the row alone: scrollIntoView would move the page under the reader as well.
export function scrollToCheckedChoice(list: HTMLElement): void {
  const checked = list.querySelector('input:checked');
  if (!checked) {
    return;
  }
  const row = list.getBoundingClientRect();
  const choice = checked.getBoundingClientRect();
  list.scrollLeft += choice.left + choice.width / 2 - (row.left + row.width / 2);
}
