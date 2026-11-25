<template>
  <section class="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8 lg:py-24">
    <h1 class="text-6xl sm:text-7xl font-extrabold tracking-tight text-[#0B1F4B] leading-none">404</h1>
    <p class="mt-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#1E56D9]">Không tìm thấy trang</p>
    <p class="mx-auto mt-4 max-w-[480px] text-sm leading-relaxed text-slate-600">Trang bạn đang tìm không tồn tại hoặc đã được di chuyển.</p>
    <router-link to="/" class="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#1E56D9] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-14px_rgba(30,86,217,0.35)] transition hover:-translate-y-px hover:bg-blue-700">Về trang chủ <ArrowRight class="h-4 w-4" /></router-link>
  </section>
</template>

<script setup>
import { ArrowRight } from 'lucide-vue-next';
</script>
