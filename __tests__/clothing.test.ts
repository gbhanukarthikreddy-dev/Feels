import { getClothingRecommendation } from '@/lib/clothing';

describe('getClothingRecommendation', () => {
  it('recommends winter coats in cold casual weather', () => {
    expect(getClothingRecommendation(15, 10, 0, 'casual').tag).toBe('HEAVY WINTER COAT');
    expect(getClothingRecommendation(34, 6, 0, 'casual').tag).toBe('WINTER COAT');
  });

  it('recommends rain gear when chilly and wet', () => {
    expect(getClothingRecommendation(46, 8, 70, 'casual').tag).toBe('RAIN JACKET & LAYERS');
    expect(getClothingRecommendation(46, 8, 10, 'casual').tag).toBe('JACKET OR FLEECE');
  });

  it('recommends mild and warm casual outfits appropriately', () => {
    expect(getClothingRecommendation(68, 5, 0, 'casual').tag).toBe(
      'LIGHT LONG SLEEVE & SHORTS'
    );
    expect(getClothingRecommendation(78, 5, 0, 'casual').tag).toBe('T-SHIRT & SHORTS');
  });

  it('adapts recommendations for run and bike activities', () => {
    expect(getClothingRecommendation(45, 5, 0, 'run').tag).toBe(
      'LIGHT LONG SLEEVE & SHORTS'
    );
    expect(getClothingRecommendation(40, 12, 0, 'bike').tag).toBe(
      'WINDBREAKER & THERMAL LAYER'
    );
  });
});
