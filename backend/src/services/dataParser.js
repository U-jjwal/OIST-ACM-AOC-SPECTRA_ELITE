/**
 * DATA PARSER SERVICE
 * 
 * Handles parsing of CSV and Excel files uploaded by users.
 * Converts raw file data into structured JSON format.
 * Skips summary/total rows and normalizes column names.
 */

import fs from 'fs';
import csv from 'csv-parser';
import xlsx from 'xlsx';

/**
 * Parses Excel (.xlsx, .xls) files
 * @param {string} filePath - Path to the Excel file
 * @returns {Array} Array of campaign objects
 */
export const parseExcel = (filePath) => {
  try {
    // Read the Excel workbook
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; // Use first sheet
    const worksheet = workbook.Sheets[sheetName];

    // Convert sheet to JSON - raw:false gets calculated values, not formulas
    let data = xlsx.utils.sheet_to_json(worksheet, {
      defval: 0,        // Default value for empty cells
      raw: false,       // Get formatted values (numbers, not formulas)
      blankrows: false  // Skip completely empty rows
    });

    console.log(`📊 Raw rows from Excel: ${data.length}`);

    const validData = [];

    for (const row of data) {
      // Try different possible column names for campaign
      const campaignName = row.campaign || row.Campaign || row['Campaign'] || '';

      // Skip summary/total rows (common in exported Excel files)
      if (!campaignName ||
        campaignName.toLowerCase().includes('total') ||
        campaignName.toLowerCase().includes('sum') ||
        campaignName === 'Grand Total') {
        continue;
      }

      // Extract numeric values from various possible column names
      const clicks = getNumericValue(row, ['clicks', 'Clicks', 'Click']);
      const impressions = getNumericValue(row, ['impressions', 'Impressions', 'Impression']);
      const cost = getNumericValue(row, ['cost', 'Cost', 'Spend', 'spend']);
      const conversions = getNumericValue(row, ['conversions', 'Conversions', 'Conv', 'conv']);
      const ctr = getNumericValue(row, ['ctr', 'CTR', 'Ctr']);
      const avgCpc = getNumericValue(row, ['avg_cpc', 'Avg CPC', 'Avg. CPC', 'avg cpc']);
      const costPerConv = getNumericValue(row, ['cost_per_conv', 'Cost/Conv', 'Cost per Conv', 'cost_per_conversion']);
      const convRate = getNumericValue(row, ['conv_rate', 'Conv Rate', 'Conversion Rate', 'conv_rate_']);
      const viewthroughConv = getNumericValue(row, ['viewthrough_conv', 'View-through Conv', 'View Through']);

      // Skip rows with no meaningful data
      if (cost === 0 && clicks === 0 && impressions === 0 && conversions === 0) {
        continue;
      }

      // Calculate missing values if needed
      let finalCtr = ctr;
      if ((!finalCtr || finalCtr === 0) && impressions > 0 && clicks > 0) {
        finalCtr = (clicks / impressions) * 100;
      }

      let finalCpc = avgCpc;
      if ((!finalCpc || finalCpc === 0) && clicks > 0 && cost > 0) {
        finalCpc = cost / clicks;
      }

      let finalCostPerConv = costPerConv;
      if ((!finalCostPerConv || finalCostPerConv === 0) && conversions > 0 && cost > 0) {
        finalCostPerConv = cost / conversions;
      }

      let finalConvRate = convRate;
      if ((!finalConvRate || finalConvRate === 0) && clicks > 0 && conversions > 0) {
        finalConvRate = (conversions / clicks) * 100;
      }

      // Create standardized campaign object
      validData.push({
        campaign: campaignName,
        campaign_state: row.campaign_state || row.State || 'Enabled',
        campaign_type: row.campaign_type || row.Type || 'Unknown',
        clicks: clicks,
        impressions: impressions,
        ctr: parseFloat(finalCtr.toFixed(2)),
        avg_cpc: parseFloat(finalCpc.toFixed(2)),
        cost: cost,
        conversions: conversions,
        viewthrough_conv: viewthroughConv,
        cost_per_conv: parseFloat(finalCostPerConv.toFixed(2)),
        conv_rate: parseFloat(finalConvRate.toFixed(2))
      });
    }

    console.log(`✅ Parsed ${validData.length} valid rows from Excel`);
    return validData;

  } catch (error) {
    console.error('Excel parsing error:', error);
    throw error;
  }
};

/**
 * Helper function to extract numeric value from multiple possible column names
 * @param {Object} row - The data row
 * @param {Array} possibleNames - Array of possible column names to try
 * @returns {number} The numeric value found
 */
function getNumericValue(row, possibleNames) {
  for (const name of possibleNames) {
    const value = row[name];
    if (value !== undefined && value !== null && value !== '') {
      const num = parseFloat(value);
      if (!isNaN(num)) return num;
    }
  }
  return 0;
}

/**
 * Parses CSV files (streaming for memory efficiency)
 * @param {string} filePath - Path to the CSV file
 * @returns {Promise<Array>} Promise resolving to array of campaign objects
 */
export const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    let rowCount = 0;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        rowCount++;
        const campaignName = data.campaign || data.Campaign || '';

        // Skip summary rows
        if (!campaignName || campaignName.toLowerCase().includes('total')) return;

        const clicks = parseFloat(data.clicks) || 0;
        const impressions = parseFloat(data.impressions) || 0;
        const cost = parseFloat(data.cost) || 0;
        const conversions = parseFloat(data.conversions) || 0;

        if (cost === 0 && clicks === 0) return;

        results.push({
          campaign: campaignName,
          clicks: clicks,
          impressions: impressions,
          cost: cost,
          conversions: conversions,
          ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
          avg_cpc: clicks > 0 ? cost / clicks : 0,
          cost_per_conv: conversions > 0 ? cost / conversions : 0,
          conv_rate: clicks > 0 ? (conversions / clicks) * 100 : 0
        });
      })
      .on('end', () => {
        console.log(`✅ Parsed ${results.length} valid rows from CSV (skipped ${rowCount - results.length} rows)`);
        resolve(results);
      })
      .on('error', reject);
  });
};
