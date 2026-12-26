// 対決のページ（縄跳び nawatobi.html・鉄骨あみだ koen_e.html）の、時期ごとの娘の体（2026-12-27「対決の体もそろえて」）
//   盤が、開く時に ?karada=shou（小学期）・chuu（中学期）を付ける。盤の街（machi3d_shou.js・machi3d_chuu_ban.js の KID_SRC）と同じ物
//   kids：キャラ → [glb の番号, [1P〜4P の絵の番号], k（glb の 1 が何 m か。無ければ 1）]／se：背（m）。頭の大きさはどの時期も同じで、背だけが伸びる
window.KID_KARADA = {
  shou: { se: 1.16, kids: {
    '元気少女': ['ef3320c9-ed6f-4a2b-8ccd-4ad25c17cea3', ['4e557f86-b93c-4dd0-8bd9-2da6e6caeb17', '4607a464-c688-4623-8b49-beee25a31d67', '2367122d-59bf-4f1a-b09f-426e7ec091f5', 'f3e20875-00b8-42b6-b6d6-4177b8f44caa']],   // genki_e4_m7_v11
    'お嬢様': ['9f00d1cb-0532-40ae-bbb6-b08357bf714e', ['931059c6-7242-439c-aa7e-e53b4c165e05', '63c272aa-d938-4370-923c-de2a6c7474f2', 'c6d75318-7046-4785-a904-0706260976a1', '014ca3e7-cb58-4b1f-8767-b85630008a66']],   // ojou_e3_m7_v12
    '秀才少女': ['6ff23398-03a0-4e7a-9bad-eac3a9d556f1', ['5900a557-187c-4667-8780-09361d6a8e67', 'e57d3751-cb58-4754-b4ca-afda82dd1add', 'bc07ddd2-c4f7-4103-8428-08227c811a08', '6c6f3fa8-cf78-46d4-8ae5-1fef0db447c7']],   // shusai_e3_m7_v9
    'ギャル少女': ['b1a088c1-7d4b-4d88-bd14-e3cb9a4051d6', ['1bc4e5fe-1500-4a07-aa2a-3b4fac5887c3', '7a5624c4-9fa4-42ce-ae86-7d4508b57ef0', '2f38a73a-b58a-455e-b486-9d9e1de00a99', '869e1e6e-053e-49e8-b970-95efef7b7a9d']],   // gal_e3_m7_v7
    '芸術少女': ['2d913854-c656-4d8c-b80d-97aa7252ef7d', ['3fd5cb83-6c9f-410d-9965-857f78844cf5', 'b4b03539-ffd3-454a-bbdb-cd7f255e030c', '6d250367-8af4-4588-b5a1-34f205a99ddc', 'bba45406-6bc7-44a0-aa34-0c8c7ddc0cdf']],   // art_e3_m7_v5
    'わんぱく少女': ['5413c9c6-cd71-48bc-894b-034296e4b1f5', ['a64ef40c-e985-426a-bb98-5aa848cbbff2', '5aa0631f-df3d-410f-81f4-40a80a0c9d4c', 'ae146b36-997a-45c7-9dc5-02912fcac96a', 'e12ae1d7-3737-4386-aa75-9578d094caae']],   // wanpaku_e3_m7_v4
  } },
  chuu: { se: 1.31, kids: {
    '元気少女': ['a9938aa9-475f-4eb6-91cf-762e03e23c26', ['fcc0dcf2-f31a-4606-9226-fc68bbdb7413', '65fa836c-709f-4a88-bb5c-a1c0bc6ef91c', '1c9de854-7afa-41e2-92b5-c24a11550258', '96e290e5-156b-4657-814a-fc6be054e13c'], 0.78],   // genki_jh_user_v6
    'お嬢様': ['8ed6759a-ed82-4add-bda1-f055e7da6946', ['0f97f6f8-08a1-4fdd-81a2-4d396026cdf4', '775ededc-2787-4886-8931-b2cecac5d3c9', 'e2adceca-cd3e-4a76-a7ff-a7cf3caa4908', 'f9c8e2ec-1298-4cd9-9cff-32df97d58565'], 1.005],   // ojou_jh_user_v4
    '秀才少女': ['1c3e762c-a423-4235-a425-b5b9cf617ddd', ['8998e090-fc25-434a-8744-37ad3b2f1c2c', 'ae43daf9-e54d-4839-936e-03edf6247901', 'dda840b5-0981-4bfd-8fde-dd2f8bc7a13c', '0f52ac8f-2962-464a-9b11-b63b945f1023'], 0.748],   // shusai_jh_user_v4
    'ギャル少女': ['fb1585c7-7fb3-429d-90a6-2e4021b06496', ['491e93d4-b4a6-4547-ab40-c24006955fd5', '59bf0fdf-c1c5-44d8-871d-7f3aef08b4b0', '37f3c479-2654-4fa4-863f-831dd83a275a', '2c709bd7-be2f-4e22-bdec-e4f471a37412'], 0.989],   // gal_jh_user_v3
    '芸術少女': ['73fadd84-b5ff-49e1-8cd9-e05954f5330a', ['e104440a-7d78-4df8-a87a-1736928a3805', 'a7236b5b-e703-43b2-84b2-a53b58238990', '7c655961-914c-46ea-a22d-4dec43803660', '1a80b376-dabf-4e7d-98b5-24d64f0fcaa4'], 1.018],   // art_jh_user_v3
    'わんぱく少女': ['f6a253a3-2c3a-41cc-a793-f48e9b37103d', ['d3929c89-a980-45f2-a2f2-baffa5c8cf6a', '40d03f54-65ca-47d0-a74e-65985d60e420', '884af2d5-f7df-48dd-b4c7-0136c5d421ef', 'e8e3b83e-44ad-4062-9d80-fa2fa935c04c'], 1.067],   // wanpaku_jh_user_v5
  } },
};
