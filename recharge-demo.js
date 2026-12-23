window.openRechargeDemo = function ({ name, price }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'recharge-demo';
  dialog.setAttribute('aria-labelledby', 'demo-title');
  dialog.innerHTML = `
    <div class="demo-bar">
      <span>DEMO ONLY</span>
      <button class="close-button" aria-label="Close demo">×</button>
    </div>
    <h2 id="demo-title" tabindex="-1" autofocus></h2>
    <div class="demo-order"><span></span><strong></strong></div>
    <div class="demo-step"></div>`;
  dialog.querySelector('.demo-order span').textContent = name;
  dialog.querySelector('.demo-order strong').textContent = price;
  dialog.querySelector('.close-button').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  const heading = dialog.querySelector('h2');
  const step = dialog.querySelector('.demo-step');

  function show(title, content) {
    heading.textContent = title;
    step.innerHTML = content;
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  function chooseCard() {
    show('Choose a test card', `
      <p>Try checkout with preset details only. No charges, coins or subscriptions.</p>
      <button class="demo-method"><i class="demo-visa" aria-hidden="true">VISA</i>Visa</button>
      <button class="demo-method"><i class="demo-mastercard" aria-hidden="true"></i>Mastercard</button>
      <button class="demo-back">Back to products</button>`);
    step.querySelector('.demo-visa').parentElement.onclick = () => testCard('Visa', '4242 4242 4242 4242');
    step.querySelector('.demo-mastercard').parentElement.onclick = () => testCard('Mastercard', '5555 5555 5555 4444');
    step.querySelector('.demo-back').onclick = () => dialog.close();
  }

  function testCard(brand, number) {
    show(`${brand} test card`, `
      <p>Only preset data can be used. Nothing is sent or saved.</p>
      <div class="demo-card" aria-live="polite">
        <span>Test card number<b>•••• •••• •••• ••••</b></span>
        <span>Expiry<b>MM/YY</b></span><span>CVV<b>•••</b></span>
      </div>
      <button class="accent-button">Fill test details</button>
      <button class="demo-back">Change card</button>`);
    step.querySelector('.demo-back').onclick = chooseCard;
    const action = step.querySelector('.accent-button');
    action.onclick = () => {
      const fields = step.querySelectorAll('.demo-card b');
      fields[0].textContent = number;
      fields[1].textContent = '12/34';
      fields[2].textContent = '123';
      action.textContent = 'Confirm demo · No charge';
      action.onclick = () => complete(brand, number.slice(-4));
    };
  }

  function complete(brand, lastFour) {
    show('Demo complete', `
      <div class="demo-result"><span aria-hidden="true">✓</span>${brand} •••• ${lastFour}</div>
      <p>No payment was made. No coins were added and no subscription was started.</p>
      <button class="accent-button">Back to products</button>`);
    step.querySelector('button').onclick = () => dialog.close();
  }

  chooseCard();
  document.body.append(dialog);
  dialog.showModal();
};
