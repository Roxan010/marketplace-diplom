let products = []; 
let cart = [];    

async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        products = await response.json();
        
        const catalog = document.getElementById('catalog');
        catalog.innerHTML = ''; 

        if (products.length === 0) {
            catalog.innerHTML = '<p>На витрине пока нет товаров. Добавьте их через админку!</p>';
            return;
        }

        products.forEach(p => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.innerHTML = `
                <h3>${p.name}</h3>
                <p>${p.description || 'Описание отсутствует'}</p>
                <div class="price-tag">${p.price} ₽</div>
                <button class="buy-button" onclick="addToCart(${p.id})">В корзину</button>
            `;
            catalog.appendChild(card);
        });
    } catch (err) {
        console.error("Ошибка загрузки товаров:", err);
        document.getElementById('catalog').innerHTML = '<p>Ошибка связи с сервером</p>';
    }
}

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        cart.push(product);
        updateCartUI();
    }
}

function updateCartUI() {
    const cartCount = document.getElementById('cart-count');
    cartCount.innerText = `Корзина: ${cart.length}`;
}

function openCheckoutModal() {
    if (cart.length === 0) {
        alert("Сначала добавьте товары в корзину!");
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price, 0);
    document.getElementById('modal-total-text').innerText = `Итого к оплате: ${total} руб.`;
    

    document.getElementById('checkout-modal').style.display = 'flex';
}


function closeCheckoutModal() {
    document.getElementById('checkout-modal').style.display = 'none';
    document.getElementById('user-contact').value = ''; // Очищаем поле ввода
}

async function submitOrder() {
    const contactInfo = document.getElementById('user-contact').value.trim();
    if (!contactInfo) {
        alert("Пожалуйста, укажите контактные данные (Телефон или Email)!");
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price, 0);
    const itemIds = cart.map(item => item.id);

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemIds, total, userContact: contactInfo }) // userContact улетает в логгер на бэкенд
        });

        if (response.ok) {
            alert(`Заказ успешно создан на сумму ${total} руб.!`);
            cart = [];
            updateCartUI();
            closeCheckoutModal(); // Закрываем форму
        } else {
            alert("Ошибка при обработке заказа сервером");
        }
    } catch (err) {
        alert("Не удалось отправить заказ. Проверьте сеть.");
    }
}

loadProducts();