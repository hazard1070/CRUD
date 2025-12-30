const { error, count } = require('console');
const express = require('express');
const { valid } = require('joi');
const fs = require('fs').promises;
const path = require('path')
const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
app.use(express.json());
app.use((req, res, next) =>{
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
    
});

async function readData() {
    try {
        await fs.access(DATA_FILE);
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);

    } catch (error) {
        if (error.code === 'ENOENT') {
            return[];
        }
        throw error;
    }
}

async function writeData(data) {
    const jsonData = JSON.stringify(data, null, 2);
    await fs.writeFile(DATA_FILE, jsonData, 'utf8');

}
function generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);

}

function validateItem(item) {
    if (!item || typeof item !== 'object') {
        return { valid: false, error: 'item must be an object' };

    }
    if (!item.name || typeof item.name !== 'string' || item.name.trim() === '') {
        return { valid: false, error: 'item must have a non-empty name field'};

    }
    return {valid: true};
}

app.get('/', (req, res) => {
    res.json({
        message: 'CRUD API SERVER',
        endpoints: {
            'GET /items': 'get all items',
            'GET /items/:id': 'get item by id',
            'POST /items': 'create new item',
            'PUT /items/:id': 'update item by ID',
            'DELETE /items/:id': 'delete item by ID'
        }
    });
});

app.get('/items', async (req, res) => {
    try {
        const items = await readData();
        res.status(200).json({
            success: true,
            count: items.length,
            data: items
        });
    } catch (error) {
        console.error('error reading items:', error);
        res.status(500).json({
            success: false,
            error: 'failed to read items'
        });

    }
});

app.get('/items/:id', async (req, res) =>{
    try {
        const { id } = req.params;
        const items = await readData();
        const item =items.find(item => item.id === id);
        if (!item) {
            return res.status(404).json({
                success: false,
                error: `item with id ${id} not found`
            });
        }
        res.status(200).json({
            success: true,
            data: item
        });
    } catch (error) {
        console.error('error reading item:', error);
        res.status(500).json({
            success: false,
            error: 'failed to read item'
        });
    }
});

app.post('/items', async (req, res) => {
    try {
        const itemData = req.body;
        const validation = validateItem(itemData);
        if(!validation.valid) {
            return res.status(400).json({
                success: false,
                error: validation.error
            });
        }
        const items = await readData();
        const newItem = {
            id: generateId(),
            ...itemData,
            createdAt: new Date().toISOString()
        };
        items.push(newItem);
        await writeData(items);
        res.status(201).json({
            success: true,
            message: 'item created successfully',
            data: newItem
        });
    } catch (error) {
        console.error('error creating item:', error);
        res.status(500).json({
            success: false,
            error: 'failed to create item'
        });
    }
});

app.put('/items/:id', async (req, res) => {
    try {
        const {id} = req.params;
        const updateData = req.body;
        const validation = validateItem(updateData);
        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                error: validation.error
            });
        }
        const items = await readData();
        const itemIndex = items.findIndex(item => item.id === id);
        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                error: `item with id ${id} not found`
            });
        }

        const updatedItem = {
            ...items[itemIndex],
            ...updateData,
            id: items[itemIndex].id,
            updatedAt: new Date().toISOString()
        };
        items[itemIndex] = updatedItem;
        await writeData(items);
        res.status(200).json({
            success: true,
            message: 'item updated successfully',
            data: updatedItem
        });
    } catch (error) {
        console.error('error updating item:', error);
        res.status(500).json({
            success: false,
            error: 'failed to update item'
        });
        
    }
});

app.delete('/items/:id', async(req, res) =>{
    try {
        const {id} = req.params;
        const items = await readData();
        const itemIndex = items.findIndex(item => item.id === id);
        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                error: `item with id ${id} not found`
            });
        }
        const deletedItem = items[itemIndex];
        items.splice(itemIndex, 1);
        await writeData(items);
        res.status(200).json({
            success: true,
            message: 'item deleted successfully',
            data: deletedItem
        });

    } catch (error) {
        console.error('error deleting item:', error);
        res.status(500).json({
            success: false,
            error: 'failed to delete item'
        });
    }
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'route not found'

    });
});

app.listen(PORT, () => {
    console.log(`\n server running on http://localhost:${PORT}`);
    console.log(`\n available endpoints:`);
    console.log(`GEt  /items     - get all items`);
    console.log(`GET   /items/:id  -get item by ID`);
    console.log(`POST  /items   - create new item`);
    console.log(`PUT  /items/:id   -update item by ID`);
    console.log(`DELETE /items/:id  -delete item by ID`);
    console.log(`\ln data file: ${DATA_FILE}`);
    console.log(`\n example post body: {"name": "apple", "price": 1.50, "quantity": 10}\n`);

});