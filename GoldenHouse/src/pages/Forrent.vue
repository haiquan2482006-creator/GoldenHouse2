<script setup>
import { ref } from 'vue';
import Navbar from '../components/Navbar.vue';

const filters = ref({
    type: '',
    price: '',
    area: ''
});

const handleSearch = () => {
    console.log('Search filters:', filters.value);
    // Add emit or router filter logic here in the future
};
</script>

<template>
    <div class="main">
        <Navbar/>
        <section class="search-section">
            <div class="search-container">
                <div class="search-header">
                    <h2 class="search-title">Tìm Kiếm Bất Động Sản Cho Thuê</h2>
                    <p class="search-subtitle">Khám phá các căn hộ, biệt thự và phòng trọ lý tưởng phù hợp với phong cách của bạn</p>
                </div>
                
                <div class="search-card">
                    <form @submit.prevent="handleSearch" class="search-form-grid">
                        <!-- Loại nhà -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-house-door-fill label-icon"></i>
                                <span>Loại nhà</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.type" class="search-select">
                                    <option value="" disabled selected>Chọn loại nhà</option>
                                    <option value="apartment">Căn hộ chung cư</option>
                                    <option value="house">Nhà riêng</option>
                                    <option value="villa">Biệt thự liền kề</option>
                                    <option value="room">Nhà trọ / Phòng trọ</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Khoảng giá -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-cash-coin label-icon"></i>
                                <span>Khoảng giá</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.price" class="search-select">
                                    <option value="" disabled selected>Chọn khoảng giá</option>
                                    <option value="1-5">1 triệu - 5 triệu</option>
                                    <option value="5-10">5 triệu - 10 triệu</option>
                                    <option value="10-20">10 triệu - 20 triệu</option>
                                    <option value="20+">Trên 20 triệu</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Diện tích -->
                        <div class="search-group">
                            <label class="search-label">
                                <i class="bi bi-arrows-fullscreen label-icon"></i>
                                <span>Diện tích</span>
                            </label>
                            <div class="select-container">
                                <select v-model="filters.area" class="search-select">
                                    <option value="" disabled selected>Chọn diện tích</option>
                                    <option value="under30">Dưới 30m²</option>
                                    <option value="30-50">30m² - 50m²</option>
                                    <option value="50-70">50m² - 70m²</option>
                                    <option value="70+">Trên 70m²</option>
                                </select>
                                <i class="bi bi-chevron-down select-arrow"></i>
                            </div>
                        </div>

                        <!-- Action Button -->
                        <div class="search-action">
                            <button type="submit" class="btn-search">
                                <i class="bi bi-search search-btn-icon"></i>
                                <span>Tìm Kiếm</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </section>
        
    </div>
</template>

<style scoped>
.main {
    margin: 0 auto;
    max-width: 1200px;
    padding: 0 20px;
}

.search-section {
    margin-top: 120px;
    margin-bottom: 40px;
    animation: fadeIn 0.8s ease-in-out;
}

.search-container {
    background: radial-gradient(circle at 10% 20%, rgba(47, 47, 47, 0.4) 0%, rgba(30, 30, 30, 0.8) 90%);
    border-radius: 20px;
    padding: 40px 30px;
    border: 1px solid rgba(212, 175, 55, 0.15);
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
}

.search-header {
    text-align: center;
    margin-bottom: 35px;
}

.search-title {
    color: #e5c158;
    font-size: 2.2rem;
    font-weight: 700;
    margin-bottom: 10px;
    letter-spacing: 0.5px;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.search-subtitle {
    color: #b0b0b0;
    font-size: 1rem;
    font-weight: 300;
    max-width: 600px;
    margin: 0 auto;
}

.search-card {
    background: rgba(25, 25, 25, 0.7);
    border-radius: 15px;
    padding: 25px;
    border: 1px solid rgba(255, 255, 255, 0.05);
}

.search-form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 20px;
    align-items: flex-end;
}

/* Adjust layout so the button fits nicely at the end */
@media (min-width: 992px) {
    .search-form-grid {
        grid-template-columns: repeat(3, 1fr) 180px;
    }
}

.search-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.search-label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #e0e0e0;
    font-size: 0.9rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.label-icon {
    color: #e5c158;
    font-size: 1.1rem;
}

.select-container {
    position: relative;
    width: 100%;
}

.search-select {
    width: 100%;
    background: rgba(40, 40, 40, 0.9);
    color: #ffffff;
    border: 1.5px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    padding: 12px 40px 12px 16px;
    font-size: 0.95rem;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
    transition: all 0.3s ease;
}

.search-select:focus {
    outline: none;
    border-color: #e5c158;
    box-shadow: 0 0 10px rgba(229, 193, 88, 0.2);
    background: rgba(50, 50, 50, 0.95);
}

.search-select:hover {
    border-color: rgba(229, 193, 88, 0.5);
}

.select-arrow {
    position: absolute;
    right: 15px;
    top: 50%;
    transform: translateY(-50%);
    color: #e5c158;
    font-size: 0.85rem;
    pointer-events: none;
    transition: transform 0.3s ease;
}

.search-select:focus + .select-arrow {
    transform: translateY(-50%) rotate(180deg);
}

.search-action {
    display: flex;
    align-items: stretch;
}

.btn-search {
    width: 100%;
    height: 48px;
    background: linear-gradient(135deg, #e5c158 0%, #c59f37 100%);
    color: #1a1a1a;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    box-shadow: 0 4px 15px rgba(229, 193, 88, 0.3);
}

.btn-search:hover {
    background: linear-gradient(135deg, #f0d175 0%, #d5ae43 100%);
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(229, 193, 88, 0.4);
}

.btn-search:active {
    transform: translateY(1px);
}

.search-btn-icon {
    font-size: 1.1rem;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>