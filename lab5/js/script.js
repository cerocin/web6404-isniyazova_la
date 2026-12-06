const API_URL = 'http://localhost:8000';
const POLL_INTERVAL_MS = 5*60*1000; // Периодическое обновление раз в 5 минут

let courses = [];

// 1. Отрисовка таблицы и карточек каталога
function renderCatalogTable(container) {
    if (!container) return;
    const rows = courses.map(c => `
        <tr>
            <td class="table__cell--left">${c.title}</td>
            <td class="table__cell--center">${c.level}</td>
            <td class="table__cell--center">${c.months} мес.</td>
            <td class="table__cell--right">${c.price.toLocaleString('ru-RU')} ₽</td>
        </tr>
    `).join('');

    container.innerHTML = `
        <table class="table">
            <caption class="table__caption">Доступные направления</caption>
            <thead>
                <tr>
                    <th class="table__cell--left">Курс</th>
                    <th class="table__cell--center">Уровень</th>
                    <th class="table__cell--center">Длительность</th>
                    <th class="table__cell--right">Цена</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

function renderCards(container) {
    if (!container) return;
    container.innerHTML = courses.map(c => `
        <article class="card animate-in">
            <div class="card__image-wrapper">
                <img src="${c.img}" alt="${c.title}" class="card__image">
            </div>
            <div class="card__content">
                <h3 class="card__title">${c.title}</h3>
                <p class="card__desc">${c.getInfo()}</p>
                <p class="card__price">${c.getPricePerMonth()} ₽ <span>/ мес.</span></p>
            </div>
        </article>
    `).join('');
}

// 2. Асинхронный GET-запрос для получения курсов с обработкой ошибок
async function fetchCourses() {
    const tableContainer = document.getElementById('catalog-table');
    const cardsContainer = document.getElementById('catalog-cards');
    const statusBox = document.getElementById('catalog-status');

    if (!tableContainer && !cardsContainer) return;

    try {
        const response = await fetch(`${API_URL}/courses`);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} (${response.statusText})`);
        }

        const data = await response.json();

        // Восстанавливаем экземпляры классов из ЛР4
        courses = data.map(item => {
            if (item.type === 'IntensiveCourse') {
                return new IntensiveCourse(item.title, item.months, item.price, item.img);
            }
            return new ExamCourse(item.title, item.level, item.months, item.price, item.examType, item.img);
        });

        if (statusBox) {
            statusBox.className = 'status-box status-box--wide';
        }

        renderCatalogTable(tableContainer);
        renderCards(cardsContainer);
    } catch (error) {
        if (statusBox) {
            statusBox.textContent = `Ошибка загрузки данных с сервера: ${error.message}`;
            statusBox.className = 'status-box status-box--wide status-box--visible status-box--error';
        }
    }
}

// 3. Динамическая валидация формы и отправка POST-запросом
function initForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const nameInput = form.elements.name;
    const emailInput = form.elements.email;
    const agreeInput = form.elements.agree;
    const submitBtn = document.getElementById('submit-btn');
    const statusBox = document.getElementById('form-status');

    const hintName = document.getElementById('hint-name');
    const hintEmail = document.getElementById('hint-email');
    const hintAgree = document.getElementById('hint-agree');

    function validateName() {
        const value = nameInput.value.trim();
        if (!value) {
            hintName.textContent = 'Поле имени обязательно для заполнения.';
            nameInput.classList.add('form__input--invalid');
            nameInput.classList.remove('form__input--valid');
            return false;
        }
        if (value.length < 2) {
            hintName.textContent = 'Введите не менее 2 символов.';
            nameInput.classList.add('form__input--invalid');
            nameInput.classList.remove('form__input--valid');
            return false;
        }
        hintName.textContent = '';
        nameInput.classList.remove('form__input--invalid');
        nameInput.classList.add('form__input--valid');
        return true;
    }

    function validateEmail() {
        const value = emailInput.value.trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value) {
            hintEmail.textContent = 'Введите адрес электронной почты.';
            emailInput.classList.add('form__input--invalid');
            emailInput.classList.remove('form__input--valid');
            return false;
        }
        if (!emailPattern.test(value)) {
            hintEmail.textContent = 'Некорректный формат email (например, name@mail.ru).';
            emailInput.classList.add('form__input--invalid');
            emailInput.classList.remove('form__input--valid');
            return false;
        }
        hintEmail.textContent = '';
        emailInput.classList.remove('form__input--invalid');
        emailInput.classList.add('form__input--valid');
        return true;
    }

    function validateAgree() {
        if (!agreeInput.checked) {
            hintAgree.textContent = 'Необходимо подтвердить согласие.';
            return false;
        }
        hintAgree.textContent = '';
        return true;
    }

    // Проверка полей в процессе ввода
    nameInput.addEventListener('input', validateName);
    emailInput.addEventListener('input', validateEmail);
    agreeInput.addEventListener('change', validateAgree);

    // Отправка данных после валидации
    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const isValid = validateName() & validateEmail() & validateAgree();
        if (!isValid) {
            statusBox.textContent = 'Исправьте ошибки в форме перед отправкой.';
            statusBox.className = 'status-box status-box--visible status-box--error';
            return;
        }

        const application = new Application({
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            course: form.elements.course.value,
            comment: form.elements.comment.value.trim(),
            agree: agreeInput.checked
        });

        submitBtn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/applications`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(application)
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();
            application.printFormatted();
            console.log('Ответ сервера:', result);

            statusBox.textContent = 'Заявка успешно отправлена на сервер!';
            statusBox.className = 'status-box status-box--visible status-box--success';

            form.reset();
            nameInput.classList.remove('form__input--valid');
            emailInput.classList.remove('form__input--valid');
        } catch (error) {
            statusBox.textContent = `Ошибка отправки формы: ${error.message}`;
            statusBox.className = 'status-box status-box--visible status-box--error';
        } finally {
            submitBtn.disabled = false;
        }
    });
}

// 4. Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    fetchCourses();

    if (document.getElementById('catalog-table') || document.getElementById('catalog-cards')) {
        setInterval(fetchCourses, POLL_INTERVAL_MS);
    }

    initForm();
});
