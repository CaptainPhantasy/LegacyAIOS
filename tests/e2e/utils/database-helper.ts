export class DatabaseHelper {
  private testData: any[] = [];

  async seedTestData(data: any) {
    this.testData.push(data);
  }

  async cleanup() {
    // Cleanup test data
    this.testData = [];
  }

  async getTestData() {
    return this.testData;
  }
}