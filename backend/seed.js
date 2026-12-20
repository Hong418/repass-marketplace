/** 資料庫初始化 & 設假資料seed */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Item = require('./models/Item');
const Comment = require('./models/Comment');

async function seed() {
    if (!process.env.MONGO_URI) {
        console.error('錯誤：還沒在 backend/.env 設定 MONGO_URI');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('已連線至MongoDB，開始重置並匯入測試資料...');

        await Comment.deleteMany({});
        await Item.deleteMany({});
        await User.deleteMany({});

        const passwordHash = await bcrypt.hash('password123', 10);

        const [lin, chen] = await User.create([
        {
            email: 'lin@repass.tw',
            passwordHash,
            nickname: '林安可',
            favorites: [],
        },
        {
            email: 'chen@repass.tw',
            passwordHash,
            nickname: '陳冠宇',
            favorites: [],
        },
        ]);

        const items = await Item.create([
        {
            title: '南西肯恩NeciKen［怪物 The Monster］ 2026 X-mas - Taipei 單張降價讓',
            category: '演唱會門票',
            price: 1000,
            originalPrice: 1380,
            condition: '未取票（提供取票序號）',
            status: '販售中',
            location: '捷運忠孝復興／海大校內面交',
            description: '朋友臨時有事無法同行，低於票面原價割愛讓給真正想去的樂迷。可約面交現場一起去超商取票，拒絕黃牛轉售。',
            sellerId: lin._id,
        },
        {
            title: '米津玄師 2026 TOUR / GHOST 夾克（L號／全新未拆）',
            category: '官方周邊',
            price: 3000,
            originalPrice: 3080,
            condition: '全新未拆封',
            status: '販售中',
            location: '7-11 賣貨便／台北面交',
            description: '現場排隊多買一件尺寸不合，吊牌與原包裝袋都完整保留。',
            sellerId: chen._id,
        },
        {
            title: '機率論 (A First Course in Probability) ROSS 原文書',
            category: '二手書',
            price: 500,
            originalPrice: 1340,
            condition: '八成新（前兩章有鉛筆筆記）',
            status: '販售中',
            location: '海大校內圖書館前／超商寄送',
            description: '修完機率論課程出清，書頁乾淨無破損、無水漬，適合資工系學生。',
            sellerId: lin._id,
        },
        {
            title: '2027 CHOSEN FESTIVAL 邱聲音樂季',
            category: '演唱會門票',
            price: 1333,
            originalPrice: 1333,
            condition: '實體票券',
            status: '洽談中',
            location: '台北車站面交',
            description: '因為和朋友購買3人套票，所以多了1張票，目前有一位買家洽談中。',
            sellerId: chen._id,
        },
        {
            title: '鈴芽之旅 (小說)',
            category: '二手書',
            price: 300,
            originalPrice: 380,
            condition: '九成新（無劃記）',
            status: '販售中',
            location: '師大校內面交',
            description: '翻閱過一次就收在書櫃，書封邊角完整如新。',
            sellerId: chen._id,
        },
        {
            title: '告五人 「你要不要變哈密瓜」互動手燈（含外盒）',
            category: '官方周邊',
            price: 150,
            originalPrice: 250,
            condition: '僅演出當晚使用過一次',
            status: '已售出',
            location: '海大校內面交',
            description: '功能完全正常，已拆除電池保存，附原廠說明書與掛繩。',
            sellerId: lin._id,
        },
        {
            title: '越南語發音入門 全新版本: 最適合初學者的越語入門學習書 (附QR Code音檔)',
            category: '二手書',
            price: 280,
            originalPrice: 500,
            condition: '九成新（第一課有少量鉛筆註記）',
            status: '販售中',
            location: '海大校內面交／超商寄送',
            description: '修完課程整理出清，附 QR Code 線上音檔可正常掃描，內頁無摺痕、無水漬。',
            sellerId: chen._id,
        },
        {
            title: '張震嶽「跟著感覺走」2027台北演唱會 4/17 座位區 單張原價讓',
            category: '演唱會門票',
            price: 2800,
            originalPrice: 2800,
            condition: '實體票券（ibon 紙票）',
            status: '販售中',
            location: '台北車站／捷運台北小巨蛋站面交',
            description: '2027/04/17（六）19:00 台北小巨蛋場次，全場非實名制。因當天臨時衝堂無法到場，依預購票面原價讓出，可約面交一手交票一手轉帳。',
            sellerId: lin._id,
        },
        {
            title: '怕胖團 不需要你的關心毛巾',
            category: '官方周邊',
            price: 350,
            originalPrice: 500,
            condition: '九成新（使用過一次已清洗）',
            status: '洽談中',
            location: '7-11 賣貨便／師大校內面交',
            description: '尺寸 34x100 公分、100% 純棉台灣製，參加音樂祭使用過一次後已套袋清洗收好，文字完整無掉色。',
            sellerId: chen._id,
        },
        {
            title: 'YOASOBI 2027 台北大巨蛋 1/9 單張（!!防黃牛示範!!）',
            category: '演唱會門票',
            price: 7880,
            originalPrice: 4880,
            condition: '未取票（系統防黃牛測試示範）',
            status: '販售中',
            location: '台北車站／捷運市政府站面交',
            description: '示範防黃牛標記用的假資料：售價（NT$7,880）高於票面原價（NT$4,880），系統會自動取消「原價讓票」綠色標章並改顯示紅色「高於原價」警示。且該場次實際採全場實名制，本筆僅供功能展示。',
            sellerId: lin._id,
        },
        ]);

        // 預設收藏
        lin.favorites.push(items[1]._id, items[4]._id, items[8]._id);
        chen.favorites.push(items[0]._id, items[7]._id);
        await lin.save();
        await chen.save();

        // 預設留言
        await Comment.create([
        {
            itemId: items[0]._id,
            authorId: chen._id,
            content: '請問這張票的入場序號是多少呢？明天中午校內可以面交取票嗎？',
        },
        {
            itemId: items[0]._id,
            authorId: lin._id,
            content: '入場序號是1256！明天中午 12:30 在活動中心旁 7-11 可以面交喔。',
        },
        {
            itemId: items[1]._id,
            authorId: lin._id,
            content: '請問 L 號的衣長大約幾公分？平常穿寬鬆適合嗎？',
        },
        {
            itemId: items[6]._id,
            authorId: lin._id,
            content: '請問書裡的 QR Code 音檔掃描後還能正常使用嗎？方不方便約超商寄送？',
        },
        {
            itemId: items[6]._id,
            authorId: chen._id,
            content: '可以喔！剛才確認過 QR Code 都能正常播放，賣貨便或店到店都可以寄。',
        },
        {
            itemId: items[7]._id,
            authorId: chen._id,
            content: '請問這張 4/17 的票是座位區嗎？週末台北車站可以面交嗎？',
        },
        {
            itemId: items[7]._id,
            authorId: lin._id,
            content: '對，是 2800 的座位區！這週末下午台北車站 M3 出口方便面交。',
        },
        {
            itemId: items[8]._id,
            authorId: lin._id,
            content: '請問毛巾邊緣有明顯起毛球嗎？如果前面的買家取消再麻煩通知我！',
        },
        {
            itemId: items[9]._id,
            authorId: chen._id,
            content: '這張票面原價不是 4,880 嗎？加價 3,000 元系統已經標示「高於原價」了喔。',
        },
        ]);

        console.log('測試資料匯入完成！');
        console.log('體驗帳號 1：lin@repass.tw / password123（林安可）');
        console.log('體驗帳號 2：chen@repass.tw / password123（陳冠宇）');
    } 
    
    catch (err) {
        console.error('匯入失敗：', err);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

seed();