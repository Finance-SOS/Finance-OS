const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const db = mongoose.connection.db;
  const txs = await db.collection('transactions').find({ recurrence: { $exists: false }, originalDate: { $exists: false } }).toArray();
  console.log('Txs without recurrence:', txs.length);
  const clones = await db.collection('transactions').find({ recurrence: { $exists: true } }).toArray();
  console.log('Clones with recurrence:', clones.length);
  const duplicates = await db.collection('transactions').find({ originalDate: { $exists: false }, recurrence: { $exists: false }, description: /^(?!.*(Parcela|\/)).*$/ }).toArray();
  
  // Actually let's just group by description and date month to find duplicates
  const allTxs = await db.collection('transactions').find({}).toArray();
  let dupCount = 0;
  let missingRecurrence = 0;
  allTxs.forEach(tx => {
     if (!tx.recurrence && tx.isFixed === false && !tx.originalDate) missingRecurrence++;
  });
  console.log('Total transactions:', allTxs.length);
  console.log('Missing recurrence on potential clones:', missingRecurrence);
  process.exit(0);
});
