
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

// Statistics
const totalMemoriesCount = document.getElementById('totalMemoriesCount');
const businessHoursCount = document.getElementById('businessHoursCount');
const servicesCount = document.getElementById('servicesCount');
const pricingCount = document.getElementById('pricingCount');

let currentUserId = null;
let allMemories = [];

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

        editButton.addEventListener('click', async () => {
            const updatedValue = prompt(
                'Edit this memory:',
                memory.memory_value
            );

            if (updatedValue === null) return;

            const cleanValue = updatedValue.trim();

            if (!cleanValue) {
                alert('Memory cannot be empty.');
                return;
            }

            if (cleanValue.length > 300) {
                alert('Memory cannot exceed 300 characters.');
                return;
            }

            editButton.disabled = true;

            try {
                const { error } = await supabase
                    .from('ai_business_memory')
                    .update({
                        memory_value: cleanValue,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', memory.id)
                    .eq('user_id', currentUserId);

                if (error) throw error;

                await loadMemories();
                alert('Memory updated successfully!');

            } catch (error) {
                console.error('Memory update error:', error);
                alert('Could not update memory. Please try again.');
            } finally {
                editButton.disabled = false;
            }
        });

        // Delete memory
        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-memory-btn';
        deleteButton.textContent = '🗑️ Delete';

        deleteButton.addEventListener('click', async () => {
            const confirmed = confirm(
                'Are you sure you want to delete this memory?'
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

                await loadMemories();
                alert('Memory deleted successfully!');

            } catch (error) {
                console.error('Memory deletion error:', error);
                alert('Could not delete memory. Please try again.');
            } finally {
                deleteButton.disabled = false;
            }
        });

        actions.append(editButton, deleteButton);
        card.append(category, content, date, actions);

        memoriesList.appendChild(card);
    });
}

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
        alert('There are no memories to export.');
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

        const confirmed = confirm(
            `Import ${backupData.memories.length} memories? Existing memories with matching keys may be updated.`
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

        await loadMemories();

        alert('Memories imported successfully!');

    } catch (error) {
        console.error('Memory import error:', error);
        alert(error.message || 'Could not import memories.');
    } finally {
        importButton.disabled = false;
        importButton.textContent = '📤 Import';
        importFileInput.value = '';
    }
});

// Clear all memories
clearAllButton.addEventListener('click', async () => {
    if (allMemories.length === 0) {
        alert('There are no memories to delete.');
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete all ${allMemories.length} saved memories? This action cannot be undone.`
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

        await loadMemories();

        alert('All memories deleted successfully!');

    } catch (error) {
        console.error('Clear memories error:', error);
        alert('Could not delete memories. Please try again.');
    } finally {
        clearAllButton.disabled = false;
        clearAllButton.textContent = '🗑️ Clear All';
    }
});

// Start page
loadMemories();
