<template>
  <LoginGuard>
    <div class="page-container">
      <div class="page-header">
        <div>
          <el-button text @click="$router.push('/collections')">
            <el-icon><ArrowLeft /></el-icon>返回
          </el-button>
          <h1 class="page-title" style="display:inline;margin-left:8px">{{ collection?.name }}</h1>
        </div>
      </div>

      <div v-if="loading" v-loading="loading" style="min-height:200px" />
      <template v-else>
        <div v-if="items.length > 0" class="card-grid">
          <div
            v-for="item in items"
            :key="item.id"
            class="anime-card"
            @click="$router.push(`/anime/${item.animeId}`)"
          >
            <div class="card-cover">
              <img
                :src="getFileUrl(item.animeCoverUrl)"
                :alt="item.animeNameCn"
              />
              <el-dropdown trigger="hover" @command="(cmd) => handleCardCommand(cmd, item)">
                <button class="card-menu-btn" @click.stop>
                  <span class="dot" />
                  <span class="dot" />
                  <span class="dot" />
                </button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="remove">
                      <el-icon><Delete /></el-icon>移除
                    </el-dropdown-item>
                    <el-dropdown-item command="move">
                      <el-icon><Rank /></el-icon>移动
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="card-info">
              <h3 class="card-title">{{ item.animeNameCn }}</h3>
              <p v-if="item.animeNameJp" class="card-subtitle">{{ item.animeNameJp }}</p>
              <div class="card-meta">
                <span v-if="item.animeBangumiScore" class="card-score">
                  <el-icon><StarFilled /></el-icon>{{ item.animeBangumiScore }}
                </span>
                <span class="card-episode">{{ item.animeEpisode || '?' }}集</span>
              </div>
              <div v-if="item.tags?.length" class="card-tags">
                <el-tag v-for="tag in item.tags.slice(0, 3)" :key="tag.id" size="small" type="info">
                  {{ tag.name }}
                </el-tag>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else description="收藏夹为空" />

        <div class="pagination-wrap">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="total, prev, pager, next"
            background
            @current-change="p => { page = p; fetchData() }"
          />
        </div>
      </template>

      <CollectionMoveDialog
        v-if="showMove"
        :anime-id="movingItem.animeId"
        :from-id="Number($route.params.id)"
        :collections="allCollections"
        @close="showMove = false"
        @moved="showMove = false; fetchData()"
      />
    </div>
  </LoginGuard>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCollectionItems, getCollections, removeFromCollection } from '@/api/collection'
import { getFileUrl } from '@/api/file'
import CollectionMoveDialog from '@/components/collection/CollectionMoveDialog.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const route = useRoute()
const loading = ref(false)
const collection = ref({ name: '' })
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const allCollections = ref([])
const showMove = ref(false)
const movingItem = ref({})

async function fetchData() {
  loading.value = true
  try {
    const [itemsRes, colRes] = await Promise.all([
      getCollectionItems(route.params.id, page.value, pageSize.value),
      getCollections(),
    ])
    items.value = itemsRes.data?.rows || []
    total.value = itemsRes.data?.total || 0
    allCollections.value = colRes.data || []
    collection.value = allCollections.value.find(c => c.id === Number(route.params.id)) || { name: '' }
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function handleCardCommand(cmd, row) {
  if (cmd === 'remove') {
    handleRemove(row)
  } else if (cmd === 'move') {
    handleOpenMove(row)
  }
}

async function handleRemove(row) {
  try {
    await ElMessageBox.confirm(`确定将「${row.animeNameCn}」从收藏夹移除？`, '提示', { type: 'warning' })
  } catch { return }
  try {
    await removeFromCollection(route.params.id, row.animeId)
    ElMessage.success('移除成功')
    fetchData()
  } catch { /* handled */ }
}

function handleOpenMove(row) {
  movingItem.value = row
  showMove.value = true
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.page-header { margin-bottom: 20px; }

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

.anime-card {
  background: #fff;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);

    .card-menu-btn {
      opacity: 1;
    }
  }
}

.card-cover {
  position: relative;
  aspect-ratio: 7/10;
  overflow: hidden;
  background: #fff0e5;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.card-menu-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 28px;
  height: 28px;
  border: none;
  background: rgba(0, 0, 0, 0.45);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;

  .dot {
    width: 3px;
    height: 3px;
    background: #fff;
    border-radius: 50%;
  }
}

.card-info {
  padding: 12px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #5c4b55;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-subtitle {
  font-size: 12px;
  color: #b79b8f;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font-size: 13px;
  color: #9a8477;
}

.card-score {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #ffb37d;
}

.card-episode {
  color: #9a8477;
}

.card-tags {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  flex-wrap: wrap;

  :deep(.el-tag) {
    background: #fff0e5;
    color: #ff8a5c;
    border-color: #ffe0c9;
  }
}

.pagination-wrap { display: flex; justify-content: center; margin-top: 24px; }
</style>
