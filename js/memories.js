
import { supabase } from './supabase.js';

// HTML elements
const memoryStatus = document.getElementById('memoryStatus');
const memoriesList = document.getElementById('memoriesList');
const memorySummary = document.getElementById('memorySummary');

const searchInput = document.getElementById('memorySearchInput');
const categoryFilter = document.getElementById('memoryCategoryFilter');

const refreshButton = document.getElementById('refreshMemoriesBtn');
const exportButton = document.getElementById('exportMemoriesBtn');
const importButton = document.getElementById('importMemoriesBtn');
const importFileInput = document.getElementById('importMemoriesFile');
const clearAllButton = document.getElementById('clearAllMemoriesBtn');
const editMemoryDialog = document.getElementById('editMemoryDialog');
const editMemoryForm = document.getElementById('editMemoryForm');
const editMemoryValue = document.getElementById('editMemoryValue');
const editMemoryFeedback = document.getElementById('editMemoryFeedback');
const saveMemoryEditButton = document.getElementById('saveMemoryEditBtn');
const confirmMemoryDialog = document.getElementById('confirmMemoryDialog');
const confirmMemoryText = document.getElementById('confirmMemoryText');
const confirmMemoryButton = document.getElementById('confirmMemoryButton');
const cancelMemoryEditButton = document.getElementById('cancelMemoryEditBtn');

// Statistics
const totalMemoriesCount = document.getElementById('totalMemoriesCount');
const businessHoursCount = document.getElementById('businessHoursCount');
const servicesCount = document.getElementById('servicesCount');
const pricingCount = document.getElementById('pricingCount');

let currentUserId = null;
let allMemories = [];
let editingMemory = null;

// Allowed categories for imported records
const allowedCategories = [
    'business_hours',
    'services',
    'pricing',
    'business_fact',
    'user_saved',
    'general'
];

// Format category names
function formatCategory(category) {
    return category.replace(/_/g, ' ');
}

function confirmAction(message, actionLabel = 'Continue') {
    confirmMemoryText.textContent = message;
    confirmMemoryButton.textContent = actionLabel;
    confirmMemoryDialog.returnValue = '';

    return new Promise(resolve => {
        confirmMemoryDialog.addEventListener(
            'close',
            () => resolve(confirmMemoryDialog.returnValue === 'confirm'),
            { once: true }
        );
        confirmMemoryDialog.showModal();
    });
}

// Update statistics
function updateStatistics() {
    totalMemoriesCount.textContent = allMemories.length;

    businessHoursCount.textContent =
        allMemories.filter(m => m.category === 'business_hours').length;

    servicesCount.textContent =
        allMemories.filter(m => m.category === 'services').length;

    pricingCount.textContent =
        allMemories.filter(m => m.category === 'pricing').length;

    const categories = new Set(
        allMemories.map(memory => memory.category)
    );

    memorySummary.textContent = allMemories.length === 0
        ? 'You have no saved memories yet.'
        : `You have ${allMemories.length} saved memories across ${categories.size} categories.`;
}

// Display memory cards
function displayMemories(memories) {
    memoriesList.innerHTML = '';

    if (memories.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'memory-empty';

        const heading = document.createElement('h3');
        heading.textContent = allMemories.length === 0
            ? 'No saved memories yet'
            : 'No matching memories found';

        const description = document.createElement('p');
        description.textContent = allMemories.length === 0
            ? 'Your AI Receptionist memories will appear here.'
            : 'Try another search term or category.';

        emptyState.append(heading, description);
        memoriesList.appendChild(emptyState);

        memoryStatus.textContent = allMemories.length === 0
            ? 'No saved memories yet.'
            : 'No matching memories found.';

        return;
    }

    memoryStatus.textContent =
        `Showing ${memories.length} of ${allMemories.length} memories.`;

    memories.forEach(memory => {
        const card = document.createElement('article');
        card.className = 'memory-card';

        const category = document.createElement('span');
        category.className = 'memory-category';
        category.textContent = formatCategory(memory.category);

        const content = document.createElement('p');
        content.textContent = memory.memory_value;

        const date = document.createElement('div');
        date.className = 'memory-date';

        date.textContent = memory.updated_at
            ? `Updated: ${new Date(memory.updated_at).toLocaleString()}`
            : '';

        const actions = document.createElement('div');
        actions.className = 'memory-card-actions';

        // Edit memory
        const editButton = document.createElement('button');
        editButton.className = 'edit-memory-btn';
        editButton.textContent = '✏️ Edit';

        editButton.addEventListener('click', () => {
            editingMemory = memory;
            editMemoryValue.value = memory.memory_value;
            editMemoryFeedback.textContent = '';
            editMemoryDialog.showModal();
            editMemoryValue.focus();
        });

        // Delete memory
        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-memory-btn';
        deleteButton.textContent = '🗑️ Delete';

        deleteButton.addEventListener('click', async () => {
            const confirmed = await confirmAction(
                'Are you sure you want to delete this memory?',
                'Delete memory'
            );

            if (!confirmed) return;

            deleteButton.disabled = true;

            try {
                const { error } = await supabase
                    .from('ai_business_memory')
                    .delete()
                    .eq('id', memory.id)
                    .eq('user_id', currentUserId);

                if (error) throw error;

                const loaded = await loadMemories();
                memoryStatus.textContent = loaded
                    ? 'Memory deleted successfully.'
                    : 'Memory deleted, but the refreshed list could not be loaded.';

            } catch (error) {
                console.error('Memory deletion error:', error);
                memoryStatus.textContent = 'Could not delete memory. Please try again.';
            } finally {
                deleteButton.disabled = false;
            }
        });

        actions.append(editButton, deleteButton);
        card.append(category, content, date, actions);

        memoriesList.appendChild(card);
    });
}

editMemoryForm.addEventListener('submit', async event => {
    event.preventDefault();

    const cleanValue = editMemoryValue.value.trim();

    if (!editingMemory || !cleanValue) {
        editMemoryFeedback.textContent = 'Memory cannot be empty.';
        return;
    }

    if (cleanValue.length > 300) {
        editMemoryFeedback.textContent = 'Memory cannot exceed 300 characters.';
        return;
    }

    saveMemoryEditButton.disabled = true;
    saveMemoryEditButton.textContent = 'Saving...';
    editMemoryFeedback.textContent = '';

    try {
        const { error } = await supabase
            .from('ai_business_memory')
            .update({
                memory_value: cleanValue,
                updated_at: new Date().toISOString()
            })
            .eq('id', editingMemory.id)
            .eq('user_id', currentUserId);

        if (error) throw error;

        editMemoryDialog.close();
        const loaded = await loadMemories();
        memoryStatus.textContent = loaded
            ? 'Memory updated successfully.'
            : 'Memory updated, but the refreshed list could not be loaded.';
    } catch (error) {
        console.error('Memory update error:', error);
        editMemoryFeedback.textContent =
            'Could not update memory. Please try again.';
    } finally {
        saveMemoryEditButton.disabled = false;
        saveMemoryEditButton.textContent = 'Save changes';
    }
});

cancelMemoryEditButton.addEventListener('click', () => {
    editMemoryDialog.close();
    editingMemory = null;
});

editMemoryDialog.addEventListener('close', () => {
    editingMemory = null;
});

// Search and filter memories
function searchMemories() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filteredMemories = allMemories.filter(memory => {
        const value = memory.memory_value.toLowerCase();
        const category = memory.category.toLowerCase();

        const matchesSearch =
            value.includes(searchTerm) ||
            category.includes(searchTerm);

        const matchesCategory =
            selectedCategory === 'all' ||
            memory.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    displayMemories(filteredMemories);
}

// Load memories
async function loadMemories() {
    memoryStatus.textContent = 'Loading memories...';
    memoriesList.innerHTML = '';

    try {
        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError || !authData.user) {
            window.location.href = './login.html';
            return;
        }

        currentUserId = authData.user.id;

        const { data: memories, error } = await supabase
            .from('ai_business_memory')
            .select(
                'id, category, memory_key, memory_value, created_at, updated_at'
            )
            .eq('user_id', currentUserId)
            .order('updated_at', { ascending: false });

        if (error) throw error;

        allMemories = memories || [];

        updateStatistics();
        searchMemories();
        return true;

    } catch (error) {
        console.error('Memory loading error:', error);

        memoryStatus.textContent =
            'Could not load memories. Please try again.';

        memorySummary.textContent =
            'Unable to load memory information.';

        memoriesList.innerHTML = `
            <div class="memory-empty">
                <h3>Unable to load memories</h3>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
        return false;
    }
}

// Search listeners
searchInput.addEventListener('input', searchMemories);
categoryFilter.addEventListener('change', searchMemories);

// Refresh memories
refreshButton.addEventListener('click', async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = 'Refreshing...';

    try {
        await loadMemories();
    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = '🔄 Refresh';
    }
});

// Export memories
exportButton.addEventListener('click', () => {
    if (allMemories.length === 0) {
        memoryStatus.textContent = 'There are no memories to export.';
        return;
    }

    const exportData = {
        exportedAt: new Date().toISOString(),
        totalMemories: allMemories.length,
        memories: allMemories
    };

    const blob = new Blob(
        [JSON.stringify(exportData, null, 2)],
        { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');

    downloadLink.href = url;
    downloadLink.download = 'ai-memories-backup.json';

    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Import memories
importButton.addEventListener('click', () => {
    importFileInput.click();
});

importFileInput.addEventListener('change', async () => {
    const file = importFileInput.files[0];

    if (!file) return;

    try {
        if (file.size > 2 * 1024 * 1024) {
            throw new Error('Backup file must be smaller than 2 MB.');
        }

        const backupData = JSON.parse(await file.text());

        if (
            !backupData ||
            !Array.isArray(backupData.memories) ||
            backupData.memories.length === 0
        ) {
            throw new Error('Invalid backup file or no memories found.');
        }

        if (backupData.memories.length > 1000) {
            throw new Error('Backup contains too many memories.');
        }

        const validMemories = backupData.memories.every(memory =>
            memory &&
            typeof memory.category === 'string' &&
            allowedCategories.includes(memory.category) &&
            typeof memory.memory_key === 'string' &&
            memory.memory_key.trim().length > 0 &&
            memory.memory_key.length <= 200 &&
            typeof memory.memory_value === 'string' &&
            memory.memory_value.trim().length > 0 &&
            memory.memory_value.length <= 300
        );

        if (!validMemories) {
            throw new Error('Backup contains invalid memory records.');
        }

        const confirmed = await confirmAction(
            `Import ${backupData.memories.length} memories? Existing memories with matching keys may be updated.`,
            'Import memories'
        );

        if (!confirmed) return;

        importButton.disabled = true;
        importButton.textContent = 'Importing...';

        const memoriesToImport = backupData.memories.map(memory => ({
            user_id: currentUserId,
            category: memory.category,
            memory_key: memory.memory_key.trim(),
            memory_value: memory.memory_value.trim(),
            updated_at: new Date().toISOString()
        }));

        // Import in batches
        for (let i = 0; i < memoriesToImport.length; i += 100) {
            const batch = memoriesToImport.slice(i, i + 100);

            const { error } = await supabase
                .from('ai_business_memory')
                .upsert(batch, {
                    onConflict: 'user_id,memory_key'
                });

            if (error) throw error;
        }

        const loaded = await loadMemories();

        memoryStatus.textContent = loaded
            ? 'Memories imported successfully.'
            : 'Memories imported, but the refreshed list could not be loaded.';

    } catch (error) {
        console.error('Memory import error:', error);
        memoryStatus.textContent = error.message || 'Could not import memories.';
    } finally {
        importButton.disabled = false;
        importButton.textContent = '📤 Import';
        importFileInput.value = '';
    }
});

// Clear all memories
clearAllButton.addEventListener('click', async () => {
    if (allMemories.length === 0) {
        memoryStatus.textContent = 'There are no memories to delete.';
        return;
    }

    const confirmed = await confirmAction(
        `Are you sure you want to delete all ${allMemories.length} saved memories? This action cannot be undone.`,
        'Delete all'
    );

    if (!confirmed) return;

    clearAllButton.disabled = true;
    clearAllButton.textContent = 'Deleting...';

    try {
        const { error } = await supabase
            .from('ai_business_memory')
            .delete()
            .eq('user_id', currentUserId);

        if (error) throw error;

        const loaded = await loadMemories();

        memoryStatus.textContent = loaded
            ? 'All memories deleted successfully.'
            : 'Memories deleted, but the refreshed list could not be loaded.';

    } catch (error) {
        console.error('Clear memories error:', error);
        memoryStatus.textContent = 'Could not delete memories. Please try again.';
    } finally {
        clearAllButton.disabled = false;
        clearAllButton.textContent = '🗑️ Clear All';
    }
});

// Start page
loadMemories();
