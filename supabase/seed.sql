-- SR Tiny Crafts — Seed Data (Matched to @sr_tinycrafts Instagram posts)

INSERT INTO public.store_settings (key, value)
VALUES (
  'general',
  '{
    "brandName": "SR Tiny Crafts",
    "tagline": "Little Hands, Big Creativity!",
    "subTagline": "More Creativity, Less Screen Time!",
    "whatsappNumber": "919966635247",
    "phoneDisplay": "+91 99666 35247",
    "instagramUrl": "https://www.instagram.com/sr_tinycrafts/",
    "address": "Prime Titania Apartments, Mokila, Hyderabad, Telangana",
    "deliveryHighlight": "Delivery Within 1 Hour in Mokila",
    "completedOrders": "200+",
    "announcement": "200+ Happy Orders Completed! · 1-Hour Local Delivery in Mokila · Unlock Lucky Spin on 25+ Sets!"
  }'::jsonb
)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO public.spinner_config (id, is_enabled, min_sets, one_spin_per_phone)
VALUES (1, true, 25, true)
ON CONFLICT (id) DO NOTHING;

-- 9 Core Product Categories
INSERT INTO public.categories (name, slug, description, color_theme, icon, sort_order) VALUES
  ('Animals', 'animals', 'Cute teddy bears, butterflies, ocean friends, snails & unicorns to paint!', 'pink', 'cat', 1),
  ('Fruits and Vegetables', 'fruits-and-vegetables', 'Juicy strawberry, pineapple, apple & watermelon DIY painting moulds.', 'amber', 'apple', 2),
  ('Cartoon Themes', 'cartoon-themes', 'Playful cars, cute characters & kid-favourite cartoon painting kits.', 'sky', 'smile', 3),
  ('Space Themes', 'space-themes', 'Astronaut, rocket & Saturn planet paint-and-play adventure sets.', 'indigo', 'rocket', 4),
  ('Christmas and Festivals', 'christmas-and-festivals', 'Festive Christmas trees, snowmen, snowflakes & seasonal keepsakes.', 'rose', 'gift', 5),
  ('God and Mythological Themes', 'god-and-mythological-themes', 'Hand-cast Lord Krishna, Ganesha & devotional figurines to paint.', 'purple', 'sparkles', 6),
  ('Educational DIY Kits', 'educational-diy-kits', 'MDF mandala crafts, washable colouring mats & school activity sets.', 'teal', 'book-open', 7),
  ('Other Return Gifts', 'other-return-gifts', 'Budget-friendly mini kits, slap bands, goal trackers & bulk party favours.', 'mint', 'party-popper', 8),
  ('Customised Gifts', 'customised-gifts', 'Custom birthday return gift sets, name tags & school event hampers.', 'violet', 'wand-sparkles', 9)
ON CONFLICT (slug) DO NOTHING;

-- Seed real products from @sr_tinycrafts Instagram posts
WITH cat AS (SELECT id, slug FROM public.categories)
INSERT INTO public.products (
  sku, name, slug, description, category_id, images,
  regular_price, offer_price, min_order_qty, bulk_threshold, bulk_order_price,
  stock, status, is_featured, is_most_ordered, is_upcoming, is_customisable, includes
) VALUES
  (
    'STC-SPC-001',
    'Astronaut Space Theme DIY Kit',
    'astronaut-space-theme-diy-kit',
    'Blast off into screen-free creativity! Kids paint their own astronaut, rocket, and ringed planet figurines with bright colours and take home their mini galaxy.',
    (SELECT id FROM cat WHERE slug = 'space-themes'),
    ARRAY['/images/products/astronaut-space-kit.jpg'],
    100, 80, 1, 25, 68, 120, 'active', true, true, false, true,
    ARRAY['3 Space DIY Toys (Astronaut, Rocket, Planet)', '4 Vibrant Paint Colours', '1 Paint Brush', 'Space Activity Backing Sheet']
  ),
  (
    'STC-ANM-001',
    'Teddy Bear Theme Painting Kit',
    'teddy-bear-theme-painting-kit',
    'Adorable teddy bears and bunny figurines ready to be painted by little hands. A huge favourite for birthday return gifts and weekend family play.',
    (SELECT id FROM cat WHERE slug = 'animals'),
    ARRAY['/images/products/teddy-bear-kit.jpg'],
    100, 80, 1, 25, 68, 150, 'active', true, true, false, true,
    ARRAY['3 Cute Teddy & Bunny Figurines', '4 Paint Colours', '1 Paint Brush', 'Gift-Ready Zip Pouch']
  ),
  (
    'STC-CRT-001',
    'Cartoon Characters 5-Toy DIY Kit',
    'cartoon-characters-5-toy-diy-kit',
    'Packed with 5 adorable cartoon-inspired figurines for hours of imaginative, screen-free painting fun. Ideal for siblings, playdates, and party favours.',
    (SELECT id FROM cat WHERE slug = 'cartoon-themes'),
    ARRAY['/images/products/cartoon-theme-kit.jpg'],
    150, 120, 1, 25, 102, 95, 'active', true, true, false, true,
    ARRAY['5 Cute Cartoon Figurines', '6 Paint Colours', '2 Paint Brushes', 'Ready-to-Gift Confetti Pack']
  ),
  (
    'STC-ANM-002',
    'Butterfly Theme 5-Toy DIY Kit',
    'butterfly-theme-5-toy-diy-kit',
    'Five intricately detailed butterfly figurines with 6 cheerful paints and 2 brushes so kids can mix colours and design their own fluttering garden.',
    (SELECT id FROM cat WHERE slug = 'animals'),
    ARRAY['/images/products/butterfly-theme-kit.jpg'],
    150, 120, 1, 25, 102, 85, 'active', true, true, false, true,
    ARRAY['5 Butterfly Figurines', '6 Paint Colours', '2 Paint Brushes', 'Ready-to-Gift Pack']
  ),
  (
    'STC-CRT-002',
    'Car Theme 3-Car DIY Kit',
    'car-theme-3-car-diy-kit',
    'Ready, set, paint! Three zoom-ready toy cars with 6 paint colours and 2 brushes—an instant hit with young car lovers and birthday party guests.',
    (SELECT id FROM cat WHERE slug = 'cartoon-themes'),
    ARRAY['/images/products/car-theme-kit.jpg'],
    150, 120, 1, 25, 102, 100, 'active', true, true, false, true,
    ARRAY['3 Racing Car Figurines', '6 Paint Colours', '2 Paint Brushes', 'Checkered Race Backing Card']
  ),
  (
    'STC-GOD-001',
    'Lord Krishna DIY Painting Kit',
    'lord-krishna-diy-painting-kit',
    'A heartwarming devotional craft kit featuring Little Krishna with his flute. Perfect for Janmashtami, Navratri return gifts, and mindful family crafting.',
    (SELECT id FROM cat WHERE slug = 'god-and-mythological-themes'),
    ARRAY['/images/products/lord-krishna-kit.jpg'],
    120, 100, 1, 25, 85, 90, 'active', true, true, false, true,
    ARRAY['1 Detailed Lord Krishna Figurine', '6 Paint Colours', '1 Paint Brush', 'Gift Pouch with Shredded Filler']
  ),
  (
    'STC-GOD-002',
    'Mythological Combo (Any 4 Pieces)',
    'mythological-combo-4-pieces',
    'Pick any 4 adorable devotional & festive figurines including Lord Krishna and Ganesha at a special combo value! Great for gifting and temple events.',
    (SELECT id FROM cat WHERE slug = 'god-and-mythological-themes'),
    ARRAY['/images/products/mythological-combo-4.jpg', '/images/products/ganesha-mould-kit.jpg'],
    280, 200, 1, 20, 175, 60, 'active', true, false, false, true,
    ARRAY['Any 4 Hand-Cast Figurines', '6 Paint Colours', '2 Paint Brushes', 'Protective Gift Packaging']
  ),
  (
    'STC-EDU-001',
    'MDF Paint & Create Kit (Set of 2)',
    'mdf-paint-create-set-of-2',
    'Two beautifully engraved mandala MDF coasters/plaques with 6 paint colours (including glitter!). Develops focus, patience, and colour sense.',
    (SELECT id FROM cat WHERE slug = 'educational-diy-kits'),
    ARRAY['/images/products/mdf-craft-set-2.jpg'],
    80, 60, 1, 25, 50, 160, 'active', true, true, false, true,
    ARRAY['2 Engraved MDF Craft Designs', '6 Paint Colours (incl. Glitter)', '1 Paint Brush', 'Ready-to-Gift Bag']
  ),
  (
    'STC-EDU-002',
    'Single MDF Craft Kit',
    'single-mdf-craft-kit',
    'Pocket-friendly single engraved MDF craft kit packed neatly in a ready-to-gift pouch. Ideal for school events, classroom rewards, and return gifts.',
    (SELECT id FROM cat WHERE slug = 'educational-diy-kits'),
    ARRAY['/images/products/mdf-craft-single.jpg'],
    40, 30, 1, 25, 25, 250, 'active', false, false, false, true,
    ARRAY['1 Engraved MDF Craft Design', '3 Paint Colours', '1 Paint Brush', 'Neat & Safe Gift Pouch']
  ),
  (
    'STC-RET-001',
    'Mini DIY Painting Kit',
    'mini-diy-painting-kit',
    'A little gift that keeps little hands busy! Loved by birthday hosts, restaurants, play zones, dental clinics, and cafes as complimentary kids gifts.',
    (SELECT id FROM cat WHERE slug = 'other-return-gifts'),
    ARRAY['/images/products/mini-diy-kit.jpg'],
    45, 35, 5, 25, 29, 300, 'active', true, true, false, true,
    ARRAY['2 Cute Mini DIY Toys', '2 Paint Colours', '1 Small Paint Brush', '1 Colouring Drawing Sheet']
  ),
  (
    'STC-RET-002',
    'Single Car Toy Painting Kit',
    'single-car-toy-painting-kit',
    'Super-value ₹30 return gift kit featuring a chunky race car toy to paint, complete with 2 paint pots and a brush inside a crisp gift bag.',
    (SELECT id FROM cat WHERE slug = 'other-return-gifts'),
    ARRAY['/images/products/single-car-kit.jpg'],
    40, 30, 5, 25, 25, 220, 'active', false, false, false, false,
    ARRAY['1 Car Toy to Paint', '2 Paint Colours', '1 Paint Brush', 'Race Track Backing Card']
  ),
  (
    'STC-XMS-001',
    'Christmas Special Paint & Play Kit',
    'christmas-special-paint-play-kit',
    'Celebrate the holidays with 3 big festive figurines (tree, snowflake, snowman) to turn into adorable keepsakes for your family tree or gifting!',
    (SELECT id FROM cat WHERE slug = 'christmas-and-festivals'),
    ARRAY['/images/products/christmas-special-kit.jpg', '/images/products/single-snowman-kit.jpg'],
    140, 110, 1, 25, 92, 75, 'active', true, false, false, true,
    ARRAY['3 Big Festive Toys', '6 Paint Colours', '1 Paint Brush', 'Festive Gift Packaging']
  ),
  (
    'STC-FRT-001',
    'Fruit Collection DIY Mould Set',
    'fruit-collection-diy-mould-set',
    'Learn fruits while painting! Includes strawberry, pineapple, apple, grapes, pear, watermelon slice & citrus moulds—great for toddlers and preschoolers.',
    (SELECT id FROM cat WHERE slug = 'fruits-and-vegetables'),
    ARRAY['/images/products/fruit-collection-kit.jpg'],
    150, 120, 1, 25, 98, 70, 'active', false, false, false, true,
    ARRAY['Assorted Fruit Figurines', '6 Bright Paint Colours', '1 Paint Brush', 'Gift-Ready Pouch']
  ),
  (
    'STC-ANM-003',
    'Ocean Friends DIY Theme Kit',
    'ocean-friends-diy-theme-kit',
    'Dive under the sea with dolphins, starfish, seahorses, shells, and fish figurines! Comes with bright aqua, coral & sunny yellow painting inspiration.',
    (SELECT id FROM cat WHERE slug = 'animals'),
    ARRAY['/images/products/ocean-friends-kit.jpg'],
    150, 120, 1, 25, 98, 80, 'active', false, false, false, true,
    ARRAY['Ocean Friends Figurines', '6 Paint Colours', '1 Paint Brush', 'Colour Reference Card']
  ),
  (
    'STC-EDU-003',
    'Reusable Washable Colouring Mat (2.7 ft)',
    'reusable-washable-colouring-mat',
    'Family get-togethers made peaceful! Huge 80x80 cm washable colouring mat that kids can colour, wash, and reuse again and again—pure screen-free joy.',
    (SELECT id FROM cat WHERE slug = 'educational-diy-kits'),
    ARRAY['/images/products/washable-colouring-mat.jpg'],
    399, 299, 1, 15, 249, 40, 'active', true, false, false, false,
    ARRAY['80 x 80 cm (2.7 Feet) Reusable Mat', 'Easy Wipe & Wash Fabric', 'Great for Family Gatherings']
  ),
  (
    'STC-CST-001',
    'School Gifting & Event Partner Pack',
    'school-gifting-partner-pack',
    'Customised school event gifts including DIY Painting Kits, Goal Trackers, Slap Bands, and prize sets tailored to your theme and budget.',
    (SELECT id FROM cat WHERE slug = 'customised-gifts'),
    ARRAY['/images/products/school-gifting-combo.jpg'],
    50, 35, 25, 25, 32, 500, 'active', true, false, false, true,
    ARRAY['Choice of DIY Kit / Goal Tracker / Slap Band', 'Custom Event Label', 'Bulk School Tie-up Pricing']
  ),
  (
    'STC-CST-002',
    'Customised Birthday Return Gift Hamper',
    'customised-birthday-return-gift-hamper',
    'Choose your child’s favourite theme (Space, Cartoon, Unicorn, Ocean, Animals, or God), add a custom birthday name tag, and we pack every gift beautifully!',
    (SELECT id FROM cat WHERE slug = 'customised-gifts'),
    ARRAY['/images/products/before-after-cat-kit.jpg', '/images/products/hero-brand-intro.jpg'],
    130, 99, 10, 25, 85, 200, 'active', true, false, false, true,
    ARRAY['Custom Name & Birthday Card', 'Choice of Any DIY Theme', 'Paints + Brush + Shredded Filler', 'Ready-to-Hand-Out Pack']
  ),
  (
    'STC-UPC-001',
    'Snail Friends & Unicorn Rainbow (Coming Soon)',
    'snail-friends-unicorn-rainbow-kit',
    'Our newest pastel collection is drying on the craft table! Funky sunglasses snails and magical unicorn & rainbow figurines launching soon.',
    (SELECT id FROM cat WHERE slug = 'animals'),
    ARRAY['/images/products/snail-friends-kit.jpg', '/images/products/unicorn-rainbow-kit.jpg'],
    140, 110, 1, 25, 95, 0, 'active', false, false, true, true,
    ARRAY['Sneak-Peek New Collection', 'Limited First Batch', 'Pre-book via WhatsApp']
  ),
  (
    'STC-UPC-002',
    'Big Size DIY Toys & Mermaid Edition',
    'big-size-diy-toys-mermaid-edition',
    'Chunkier 8cm+ figurines (lion, unicorn, castle, mermaid) designed for bigger masterpieces and desk display keepsakes!',
    (SELECT id FROM cat WHERE slug = 'customised-gifts'),
    ARRAY['/images/products/big-size-diy-kit.jpg', '/images/products/mermaid-mould-kit.jpg'],
    160, 130, 1, 25, 110, 0, 'active', false, false, true, true,
    ARRAY['Extra-Large 8cm+ Figurines', '6 Paint Colours + Glitter Option', 'Coming Soon — Reserve on WhatsApp']
  )
ON CONFLICT (sku) DO NOTHING;

-- Seed real customer feedback from @sr_tinycrafts Instagram screenshots
INSERT INTO public.reviews (customer_name, location, rating, comment, image_url, is_approved) VALUES
  (
    'Happy Parent · Mokila',
    'Prime Titania, Mokila',
    5,
    'Thank you so much! The kids had such a wonderful time painting these moulds. It was such a fun and creative activity that kept them engaged and gave them lovely quality time away from screens. Definitely recommending to all parents!',
    '/images/reviews/wa-review-moulds.jpg',
    true
  ),
  (
    'Toddler Mom · Hyderabad',
    'Hyderabad',
    5,
    'Such a wonderful, screen-free holiday activity that kept my toddler happily engaged for hours! Great way to practice fine motor skills and hand-eye coordination. Everything needed comes right in the box, super convenient for parents.',
    '/images/reviews/wa-review-christmas.jpg',
    true
  ),
  (
    'Dolly Susan & Friends',
    'Mokila, Hyderabad',
    5,
    'Mine & Advaith''s creativity with colors! Thank you for the paint set — kids loved it and they finished it so quickly!',
    '/images/reviews/wa-review-tree.jpg',
    true
  ),
  (
    'Meena & Ragav',
    'Hyderabad',
    5,
    'Thank you SR Tiny Crafts for making my kid happily engaged in this activity! From painting cute toys to creating a beautiful scene, our little artist had a super creative time.',
    '/images/reviews/customer-feedback-collage.jpg',
    true
  )
ON CONFLICT DO NOTHING;
