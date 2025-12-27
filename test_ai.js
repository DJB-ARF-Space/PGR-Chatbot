require('dotenv').config();
const { analyzeComplaint } = require('./src/services/aiService');

async function testRules() {
  console.log("🔍 Testing AI Rule Book Compliance...\n");

  // TEST 1: CRM - Dirty Water
  const t1 = "My name is Rahul, number 9876543210. Getting very dirty black water in Rohini Sec 16.";
  console.log(`🔹 Input 1: "${t1}"`);
  const r1 = await analyzeComplaint(t1, {});
  console.log(`👉 Cat: ${r1.extractedData.category} | SubCat: ${r1.extractedData.subCategory}`);
  console.log("-------------------------------------------------");

  // TEST 2: CRM - Manhole
  const t2 = "Road par gutter ka dhakkan gayab hai, koi gir jayega.";
  console.log(`🔹 Input 2: "${t2}"`);
  const r2 = await analyzeComplaint(t2, {});
  console.log(`👉 Cat: ${r2.extractedData.category} | SubCat: ${r2.extractedData.subCategory}`);
  console.log("-------------------------------------------------");

  // TEST 3: RMS - Billing
  const t3 = "Bill is too high this month. I want to complain.";
  console.log(`🔹 Input 3: "${t3}"`);
  const r3 = await analyzeComplaint(t3, {});
  console.log(`👉 Cat: ${r3.extractedData.category} | SubCat: ${r3.extractedData.subCategory}`);
}

testRules();