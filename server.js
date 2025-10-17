const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const PRODUCTS_FILE = path.join(__dirname, 'products.json');

// Middleware to parse JSON request bodies
app.use(express.json());

// ✅ Utility function to read products from file
const readProducts = () => {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading products file:', error);
    return [];
  }
};

// ✅ Utility function to write products to file
const writeProducts = (products) => {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing products file:', error);
    return false;
  }
};

// ✅ GET /products → return all products
app.get('/products', (req, res) => {
  try {
    const products = readProducts();
    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving products',
      error: error.message
    });
  }
});

// ✅ GET /products/instock → return only in-stock products
app.get('/products/instock', (req, res) => {
  try {
    const products = readProducts();
    const inStockProducts = products.filter(product => product.inStock === true);
    res.status(200).json({
      success: true,
      count: inStockProducts.length,
      data: inStockProducts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving in-stock products',
      error: error.message
    });
  }
});

// ✅ POST /products → add a new product
app.post('/products', (req, res) => {
  try {
    const { name, price, inStock } = req.body;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Product name is required and must be a string'
      });
    }

    if (price === undefined || typeof price !== 'number' || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Product price is required and must be a non-negative number'
      });
    }

    if (typeof inStock !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'inStock must be a boolean value'
      });
    }

    const products = readProducts();
    const newId = products.length > 0
      ? Math.max(...products.map(p => p.id)) + 1
      : 1;

    const newProduct = { id: newId, name, price, inStock };
    products.push(newProduct);

    if (writeProducts(products)) {
      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: newProduct
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error saving product'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating product',
      error: error.message
    });
  }
});

// ✅ PUT /products/:id → update an existing product
app.put('/products/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const products = readProducts();
    const productIndex = products.findIndex(p => p.id === productId);

    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Product with ID ${productId} not found`
      });
    }

    const { name, price, inStock } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Product name must be a string'
        });
      }
      products[productIndex].name = name;
    }

    if (price !== undefined) {
      if (typeof price !== 'number' || price < 0) {
        return res.status(400).json({
          success: false,
          message: 'Product price must be a non-negative number'
        });
      }
      products[productIndex].price = price;
    }

    if (inStock !== undefined) {
      if (typeof inStock !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'inStock must be a boolean value'
        });
      }
      products[productIndex].inStock = inStock;
    }

    if (writeProducts(products)) {
      res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: products[productIndex]
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error updating product'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating product',
      error: error.message
    });
  }
});

// ✅ DELETE /products/:id → delete a product by ID
app.delete('/products/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const products = readProducts();
    const productIndex = products.findIndex(p => p.id === productId);

    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Product with ID ${productId} not found`
      });
    }

    const deletedProduct = products.splice(productIndex, 1)[0];

    if (writeProducts(products)) {
      res.status(200).json({
        success: true,
        message: `Product with ID ${productId} deleted successfully`,
        data: deletedProduct
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error deleting product'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting product',
      error: error.message
    });
  }
});

// ✅ 404 Handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// ✅ Start server
app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
  console.log(`📂 Products file: ${PRODUCTS_FILE}`);
});
