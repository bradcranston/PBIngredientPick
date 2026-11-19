let allIngredients = [];
let currentMode = null; // 'Ingredients' or 'Components', set by FileMaker on load

const list = document.getElementById('ingredient-list');
const filterInput = document.getElementById('filter-input');
const headerTitle = document.getElementById('header-title');
const refreshBtn = document.getElementById('refresh-btn');
const closeBtn = document.getElementById('close-btn');

// singular label for header/placeholder text, e.g. "Ingredients" -> "Ingredient"
function singularLabel() {
  return currentMode.replace(/s$/, '');
}

function updateModeDisplay() {
  if (!currentMode) return;
  headerTitle.textContent = `Select ${singularLabel()}`;
  filterInput.placeholder = `Search ${currentMode.toLowerCase()}…`;
}

refreshBtn.addEventListener('click', function () {
  if (window.FileMaker) {
    window.FileMaker.PerformScript(
      'Ingredient Picker',
      JSON.stringify({ mode: 'load', pickerMode: currentMode })
    );
  }
});

closeBtn.addEventListener('click', function () {
  if (window.FileMaker) {
    window.FileMaker.PerformScript(
      'Ingredient Picker',
      JSON.stringify({ mode: 'close', pickerMode: currentMode })
    );
  }
});


// ─── Render ──────────────────────────────────────────────────────────────────

function renderList(items) {
  list.innerHTML = '';

  if (items.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.textContent = currentMode ? `No ${currentMode.toLowerCase()} found` : 'No items found';
    list.appendChild(li);
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'ingredient-item';
    li.textContent = item.description;
    li.dataset.id = item.id;
    li.addEventListener('click', function () {
      list
        .querySelectorAll('.ingredient-item.selected')
        .forEach((el) => el.classList.remove('selected'));
      this.classList.add('selected');
      sendToFileMaker(item);
    });
    fragment.appendChild(li);
  });
  list.appendChild(fragment);
}

// ─── Filter ───────────────────────────────────────────────────────────────────

function applyFilter(query) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? allIngredients.filter((item) =>
        item.description.toLowerCase().includes(q)
      )
    : allIngredients;
  renderList(filtered);
}

filterInput.addEventListener('input', function () {
  applyFilter(this.value);
});

// ─── FileMaker bridge ────────────────────────────────────────────────────────

function sendToFileMaker(item) {
  if (window.FileMaker) {
    window.FileMaker.PerformScript(
      'Ingredient Picker',
      JSON.stringify({
        id: item.id,
        description: item.description,
        mode: 'select',
        pickerMode: currentMode,
      })
    );
  }
}

/**
 * Called by FileMaker via "Perform JavaScript in Web Viewer".
 * @param {string|Array} jsonData  JSON string or parsed array of
 *   { description: string, id: string } objects.
 * @param {string} [mode]  'Ingredients' or 'Components'; defaults to 'Ingredients'.
 */
window.loadIngredients = function (jsonData, mode) {
  try {
    const data =
      typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
    if (!Array.isArray(data)) throw new TypeError('Expected an array');
    if (mode === 'Ingredients' || mode === 'Components') currentMode = mode;
    updateModeDisplay();
    allIngredients = data.slice().sort((a, b) =>
      a.description.localeCompare(b.description)
    );
    filterInput.value = '';
    renderList(allIngredients);
  } catch (err) {
    console.error('loadIngredients: invalid data —', err);
  }
};