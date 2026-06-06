import { marketDataService } from '../src/services/MarketDataService';

async function run() {
  try {
    const copper = await marketDataService.getCopperPrice();
    const gold = await marketDataService.getGoldPrice();
    const iron = await marketDataService.getIronOrePrice();
    const coal = await marketDataService.getCoalPrice();
    console.log('=== Copper ===');
    console.log(JSON.stringify(copper, null, 2));
    console.log('=== Gold ===');
    console.log(JSON.stringify(gold, null, 2));
    console.log('=== Iron ===');
    console.log(JSON.stringify(iron, null, 2));
    console.log('=== Coal ===');
    console.log(JSON.stringify(coal, null, 2));
  } catch (err) {
    console.error('Error:', err);
  }
}

run();
