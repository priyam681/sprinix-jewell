/* Ring size finder on the product page: built after the dialog opens, so it can measure its width. */
document.addEventListener('click', function (event) {
  var open = event.target.closest('[data-sizer-open]');
  if (!open) return;
  var modal = document.getElementById(open.dataset.modalOpen);
  var template = modal && modal.querySelector('[data-sizer-template]');
  if (!template) return;
  // Out of the product form, so animated parents cannot offset the fixed dialog.
  if (modal.parentElement !== document.body) document.body.appendChild(modal);
  setTimeout(function () {
    var slot = modal.querySelector('[data-sizer-slot]');
    if (!slot.childElementCount) slot.appendChild(template.content.cloneNode(true));
  }, 0);
});
