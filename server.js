import dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

// import './CONFIG/db.config'
import app from './app.js'
import dbConnection from './CONFIG/db.config.js';


const port=process.env.PORT

app.listen(port,()=>{
    dbConnection();
    console.log(`APP IS LISTNING ON :  ${port}!`)
})