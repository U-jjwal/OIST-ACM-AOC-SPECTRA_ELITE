import * as lancedb from '@lancedb/lancedb';
import { v4 as uuidv4 } from 'uuid';

class VectorStore {
  constructor() {
    this.db = null;
    this.table = null;
    this.tableName = 'campaign_vectors';
    this.initialized = false;
    this.vectorDimension = 384;
  }

  async initialize() {
    try {
      this.db = await lancedb.connect('./lancedb_data');
      const tables = await this.db.tableNames();
      
      if (!tables.includes(this.tableName)) {
        // Create table with simple schema (no complex nested types)
        const initialData = [{
          id: "init",
          vector: new Array(this.vectorDimension).fill(0),
          text: "",
          month: "",
          campaignName: "",
          spend: 0,
          conversions: 0,
          cpa: 0,
          ctr: 0,
          clicks: 0,
          impressions: 0,
          cpc: 0,
          timestamp: Date.now()
        }];
        
        this.table = await this.db.createTable(this.tableName, initialData);
        console.log(`✅ Created fresh vector table`);
        
        // Remove the initial placeholder
        await this.table.delete(`id = 'init'`);
      } else {
        this.table = await this.db.openTable(this.tableName);
        console.log('✅ Opened existing vector table');
      }
      
      const count = await this.table.countRows();
      console.log(`📊 Existing vectors: ${count}`);
      this.initialized = true;
      return true;
    } catch (error) {
      console.error('Vector store error:', error);
      return false;
    }
  }

  async addVectors(vectorsData) {
    if (!this.initialized) await this.initialize();
    if (!vectorsData || vectorsData.length === 0) return 0;
    
    try {
      // Prepare records without nested metadata objects
      const records = vectorsData.map(data => ({
        id: uuidv4(),
        vector: data.vector,
        text: data.text.substring(0, 500), // Limit text length
        month: data.month || "",
        campaignName: data.campaignName || "",
        spend: data.metadata?.spend || 0,
        conversions: data.metadata?.conversions || 0,
        cpa: data.metadata?.cpa || 0,
        ctr: data.metadata?.ctr || 0,
        clicks: data.metadata?.clicks || 0,
        impressions: data.metadata?.impressions || 0,
        cpc: data.metadata?.cpc || 0,
        timestamp: Date.now()
      }));
      
      // Add in batches to avoid memory issues
      const batchSize = 50;
      let added = 0;
      
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        await this.table.add(batch);
        added += batch.length;
        console.log(`   Added batch ${Math.floor(i/batchSize) + 1}: ${batch.length} vectors`);
      }
      
      const newCount = await this.table.countRows();
      console.log(`✅ Total vectors in DB: ${newCount}`);
      return added;
    } catch (error) {
      console.error('Add vectors error:', error);
      return 0;
    }
  }

  async searchSimilar(queryVector, companyId, limit = 10) {
    if (!this.initialized) await this.initialize();
    
    try {
      let qVector = [...queryVector];
      if (qVector.length !== this.vectorDimension) {
        if (qVector.length > this.vectorDimension) {
          qVector = qVector.slice(0, this.vectorDimension);
        } else {
          while (qVector.length < this.vectorDimension) {
            qVector.push(0);
          }
        }
      }
      
      const results = await this.table
        .search(qVector)
        .limit(limit)
        .toArray();
      
      // Fix score calculation - use absolute value or normalize
      return results.map(result => {
        // LanceDB returns _distance (lower is better)
        // Convert to similarity score (0 to 1, higher is better)
        let score = result._distance !== undefined ? 1 / (1 + result._distance) : 0.5;
        
        return {
          id: result.id,
          text: result.text,
          month: result.month,
          campaignName: result.campaignName,
          score: Math.min(0.95, Math.max(0.05, score)), // Clamp between 0.05 and 0.95
          spend: result.spend || 0,
          conversions: result.conversions || 0,
          cpa: result.cpa || 0,
          ctr: result.ctr || 0,
          clicks: result.clicks || 0,
          impressions: result.impressions || 0,
          cpc: result.cpc || 0
        };
      });
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  }

  async getCount() {
    if (!this.initialized) await this.initialize();
    try {
      return await this.table.countRows();
    } catch (error) {
      return 0;
    }
  }

  async deleteAll() {
    if (!this.initialized) await this.initialize();
    try {
      await this.db.dropTable(this.tableName);
      this.initialized = false;
      console.log('✅ Deleted all vectors');
      return true;
    } catch (error) {
      console.error('Delete error:', error);
      return false;
    }
  }

  async deleteByMonth(month) {
    if (!this.initialized) await this.initialize();
    if (!month) return false;
    try {
      await this.table.delete(`month = '${month}'`);
      console.log(`✅ Deleted existing vectors for month: ${month}`);
      return true;
    } catch (error) {
      console.error(`Delete by month error (${month}):`, error);
      return false;
    }
  }
}

export default new VectorStore();
