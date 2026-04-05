// Mock data for testing without backend
export const mockFiles = [
  {
    _id: '1',
    originalName: 'sales_data_2024.xlsx',
    fileName: 'sales_data_2024.xlsx',
    fileSize: 45678,
    fileType: '.xlsx',
    status: 'completed',
    createdAt: '2024-01-15T10:30:00Z',
    summary: {
      totalRows: 150,
      totalColumns: 8,
      columnNames: ['Date', 'Product', 'Sales', 'Quantity', 'Profit', 'Region', 'Category', 'Discount'],
      basicStats: {
        Sales: { mean: 1250.50, min: 100, max: 5000 },
        Quantity: { mean: 25, min: 1, max: 100 },
        Profit: { mean: 350.75, min: 20, max: 1500 }
      }
    }
  },
  {
    _id: '2',
    originalName: 'customer_feedback.csv',
    fileName: 'customer_feedback.csv',
    fileSize: 23456,
    fileType: '.csv',
    status: 'completed',
    createdAt: '2024-01-10T14:20:00Z',
    summary: {
      totalRows: 500,
      totalColumns: 6,
      columnNames: ['CustomerID', 'Rating', 'Feedback', 'Date', 'Product', 'Sentiment']
    }
  },
  {
    _id: '3',
    originalName: 'inventory_report.xlsx',
    fileName: 'inventory_report.xlsx',
    fileSize: 67890,
    fileType: '.xlsx',
    status: 'completed',
    createdAt: '2024-01-05T09:15:00Z',
    summary: {
      totalRows: 75,
      totalColumns: 5,
      columnNames: ['ProductID', 'ProductName', 'Stock', 'Price', 'Category']
    }
  }
];

export const mockAnalytics = {
  '1': {
    summary: {
      Sales: { mean: 1250.50, median: 1100, min: 100, max: 5000, stdDev: 850.25 },
      Quantity: { mean: 25, median: 20, min: 1, max: 100, stdDev: 15.5 },
      Profit: { mean: 350.75, median: 300, min: 20, max: 1500, stdDev: 280.5 }
    },
    correlations: {
      'Sales-Quantity': 0.85,
      'Sales-Profit': 0.92,
      'Quantity-Profit': 0.78
    },
    recommendations: [
      'High correlation between Sales and Profit - focus on high sales products',
      'Consider analyzing seasonal trends in sales data',
      'Check for outliers in Profit column - some values are significantly higher'
    ]
  }
};

// Mock API functions
export const mockFileService = {
  getFiles: () => Promise.resolve({ data: { files: mockFiles, pagination: { total: mockFiles.length, pages: 1 } } }),
  getFile: (id) => Promise.resolve({ data: { file: mockFiles.find(f => f._id === id) } }),
  uploadFile: (formData) => {
    const newFile = {
      _id: String(Date.now()),
      originalName: formData.get('file').name,
      fileSize: formData.get('file').size,
      status: 'completed',
      createdAt: new Date().toISOString(),
      summary: { totalRows: 100, totalColumns: 5 }
    };
    return Promise.resolve({ data: { file: newFile, success: true } });
  },
  deleteFile: () => Promise.resolve({ data: { success: true } }),
  downloadFile: () => Promise.resolve({ data: new Blob() })
};

export const mockAnalyticsService = {
  getAnalytics: (fileId) => Promise.resolve({ data: { analytics: mockAnalytics[fileId] || mockAnalytics['1'] } }),
  generateAnalytics: () => Promise.resolve({ data: { analytics: mockAnalytics['1'] } })
};